import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Eye, Layers, RotateCcw, X } from "lucide-react";
import { InfoTip } from "./InfoTip";
import {
  ALL_ROOMS_3D,
  BUILDING_FLOORS_3D,
  CATEGORY_COLORS_3D,
  type Floor3DId,
  type Room3D,
  type RoomCategory3D,
} from "../data/building3d";

interface BuildingPlan3DProps {
  searchQuery?: string;
}

function makeLabelTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Rounded dark pill for crisp readability across light & dark themes
  const pad = 12;
  const r = 22;
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.beginPath();
  ctx.roundRect(pad, 16, canvas.width - pad * 2, 64, r);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text.slice(0, 10), canvas.width / 2, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default function BuildingPlan3D({ searchQuery = "" }: BuildingPlan3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeFloor, setActiveFloor] = useState<Floor3DId | "all">("all");
  const [selectedRoom, setSelectedRoom] = useState<Room3D | null>(null);
  const [topView, setTopView] = useState(false);

  const matchedRoomIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return new Set<string>();
    return new Set(
      ALL_ROOMS_3D.filter(
        (r) =>
          r.code.toLowerCase().includes(q) ||
          r.name.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          (r.note || "").toLowerCase().includes(q)
      ).map((r) => r.id)
    );
  }, [searchQuery]);

  // Refs shared with the animation loop without rebuilding the WebGL scene
  const floorGroupsRef = useRef<Map<Floor3DId, THREE.Group>>(new Map());
  const roomMeshesRef = useRef<Map<string, { mesh: THREE.Mesh; room: Room3D; mat: THREE.MeshStandardMaterial }>>(new Map());
  const targetCamPosRef = useRef(new THREE.Vector3(30, 26, 36));
  const targetLookAtRef = useRef(new THREE.Vector3(1, 7.5, 0));
  const animatingCamRef = useRef(false);

  // Sync camera preset when switching floor or view mode
  const focusFloor = (floor: Floor3DId | "all", useTop = false) => {
    setActiveFloor(floor);
    setTopView(useTop);
    if (floor === "all") {
      targetLookAtRef.current.set(1, 7.5, 0);
      targetCamPosRef.current.copy(
        useTop ? new THREE.Vector3(1, 56, 6) : new THREE.Vector3(30, 26, 36)
      );
    } else {
      const cfg = BUILDING_FLOORS_3D.find((f) => f.id === floor);
      if (cfg) {
        const cx = cfg.slabX;
        targetLookAtRef.current.set(cx, cfg.y + 0.8, cfg.slabZ);
        targetCamPosRef.current.copy(
          useTop ? new THREE.Vector3(cx, cfg.y + 38, cfg.slabZ + 3.5) : new THREE.Vector3(cx + 14, cfg.y + 20, cfg.slabZ + 24)
        );
      }
    }
    animatingCamRef.current = true;
  };

  // Auto-focus first matched room when search narrows down
  useEffect(() => {
    if (matchedRoomIds.size === 0) return;
    const first = ALL_ROOMS_3D.find((r) => matchedRoomIds.has(r.id));
    if (!first) return;
    setSelectedRoom(first);
    const cfg = BUILDING_FLOORS_3D.find((f) => f.id === first.floorId);
    if (!cfg) return;
    setActiveFloor(first.floorId);
    targetLookAtRef.current.set(first.x, cfg.y + 1, first.z);
    targetCamPosRef.current.set(first.x + 10, cfg.y + 15, first.z + 18);
    animatingCamRef.current = true;
  }, [matchedRoomIds]);

  // Build Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.5, 220);
    camera.position.copy(targetCamPosRef.current);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Architectural soft lighting
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x64748b, 1.35);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 1.45);
    key.position.set(28, 42, 26);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0x93c5fd, 0.65);
    fill.position.set(-24, 18, -20);
    scene.add(fill);

    // Subtle ground grid under RDC
    const grid = new THREE.GridHelper(52, 26, 0x94a3b8, 0xcbd5e1);
    grid.position.set(0.5, -0.36, 0);
    const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.28;
    });
    scene.add(grid);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 10;
    controls.maxDistance = 76;
    controls.maxPolarAngle = Math.PI / 2.06;
    controls.minPolarAngle = 0.12;
    controls.target.copy(targetLookAtRef.current);
    controls.addEventListener("start", () => {
      animatingCamRef.current = false;
    });

    const disposables: Array<{ dispose: () => void }> = [];
    const clickableMeshes: THREE.Mesh[] = [];
    const floorGroups = new Map<Floor3DId, THREE.Group>();
    const roomMeshes = new Map<string, { mesh: THREE.Mesh; room: Room3D; mat: THREE.MeshStandardMaterial }>();

    for (const floor of BUILDING_FLOORS_3D) {
      const group = new THREE.Group();
      group.position.y = floor.y;

      // Floor slab (frosted architectural glass)
      const slabGeo = new THREE.BoxGeometry(floor.slabW, 0.26, floor.slabD);
      const slabMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.56,
        roughness: 0.38,
        metalness: 0.05,
      });
      const slab = new THREE.Mesh(slabGeo, slabMat);
      slab.position.set(floor.slabX, -0.14, floor.slabZ);
      group.add(slab);
      disposables.push(slabGeo, slabMat);

      const slabEdgesGeo = new THREE.EdgesGeometry(slabGeo);
      const slabEdgesMat = new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.45 });
      const slabEdges = new THREE.LineSegments(slabEdgesGeo, slabEdgesMat);
      slab.add(slabEdges);
      disposables.push(slabEdgesGeo, slabEdgesMat);

      // Floor tag pill on the front-left corner
      const floorTex = makeLabelTexture(floor.shortLabel);
      const floorTagGeo = new THREE.PlaneGeometry(3.2, 1.2);
      const floorTagMat = new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, side: THREE.DoubleSide });
      const floorTag = new THREE.Mesh(floorTagGeo, floorTagMat);
      floorTag.position.set(floor.slabX - floor.slabW / 2 - 2.1, 0.85, floor.slabZ + floor.slabD / 2 - 0.6);
      group.add(floorTag);
      disposables.push(floorTex, floorTagGeo, floorTagMat);

      // Rooms
      for (const room of floor.rooms) {
        const h = room.height ?? 1.65;
        const geo = new THREE.BoxGeometry(room.w, h, room.d);
        const colorHex = CATEGORY_COLORS_3D[room.category];
        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(colorHex),
          transparent: true,
          opacity: 0.72,
          roughness: 0.32,
          metalness: 0.08,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(room.x, h / 2, room.z);
        mesh.userData = { roomId: room.id };
        group.add(mesh);
        clickableMeshes.push(mesh);
        roomMeshes.set(room.id, { mesh, room, mat });
        disposables.push(geo, mat);

        const edgeGeo = new THREE.EdgesGeometry(geo);
        const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.48 });
        mesh.add(new THREE.LineSegments(edgeGeo, edgeMat));
        disposables.push(edgeGeo, edgeMat);

        if (room.showLabel) {
          const tex = makeLabelTexture(room.code);
          const lGeo = new THREE.PlaneGeometry(Math.min(room.w + 0.5, 2.7), 0.96);
          const lMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
          const label = new THREE.Mesh(lGeo, lMat);
          label.position.set(room.x, h + 0.25, room.z);
          label.rotation.x = -Math.PI / 2.6;
          group.add(label);
          disposables.push(tex, lGeo, lMat);
        }
      }

      scene.add(group);
      floorGroups.set(floor.id, group);
    }

    floorGroupsRef.current = floorGroups;
    roomMeshesRef.current = roomMeshes;

    // Raycaster picking (distinguish click/tap from orbit drag)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointer, camera);

      const visibleClickables = clickableMeshes.filter((m) => {
        const parent = m.parent;
        return parent ? parent.visible : true;
      });
      const hits = raycaster.intersectObjects(visibleClickables, false);
      if (hits.length > 0) {
        const roomId = hits[0].object.userData.roomId as string;
        const entry = roomMeshes.get(roomId);
        if (entry) {
          setSelectedRoom(entry.room);
          return;
        }
      }
      setSelectedRoom(null);
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, entry.contentRect.width);
        const h = Math.max(260, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    const timer = new THREE.Timer();
    timer.connect(document);

    renderer.setAnimationLoop(() => {
      timer.update();
      const dt = Math.min(timer.getDelta(), 0.05);

      if (animatingCamRef.current) {
        const lerpAlpha = 1 - Math.exp(-dt * 6);
        camera.position.lerp(targetCamPosRef.current, lerpAlpha);
        controls.target.lerp(targetLookAtRef.current, lerpAlpha);
        if (
          camera.position.distanceTo(targetCamPosRef.current) < 0.15 &&
          controls.target.distanceTo(targetLookAtRef.current) < 0.1
        ) {
          animatingCamRef.current = false;
        }
      }

      controls.update(dt);
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  // Update floor visibility & room highlights whenever state changes
  useEffect(() => {
    const floorGroups = floorGroupsRef.current;
    floorGroups.forEach((group, id) => {
      group.visible = activeFloor === "all" || activeFloor === id;
    });

    const hasSearch = matchedRoomIds.size > 0;
    roomMeshesRef.current.forEach(({ room, mat }) => {
      const isSelected = selectedRoom?.id === room.id;
      const isMatch = matchedRoomIds.has(room.id);
      if (isSelected) {
        mat.opacity = 0.98;
        mat.emissive.setHex(0x38bdf8);
        mat.emissiveIntensity = 0.55;
      } else if (hasSearch) {
        mat.opacity = isMatch ? 0.95 : 0.16;
        mat.emissive.setHex(isMatch ? 0xfbbf24 : 0x000000);
        mat.emissiveIntensity = isMatch ? 0.4 : 0;
      } else {
        mat.opacity = 0.72;
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
      }
    });
  }, [activeFloor, selectedRoom, matchedRoomIds]);

  const legendItems = Object.entries(CATEGORY_COLORS_3D) as Array<[RoomCategory3D, string]>;
  const activeFloorCfg = BUILDING_FLOORS_3D.find((f) => f.id === activeFloor);

  return (
    <div className="plan3d-shell">
      {/* Top floating controls */}
      <div className="plan3d-overlay-top">
        <div className="plan3d-pill-bar scroll-x" role="tablist" aria-label="Choisir un étage">
          <button
            type="button"
            className={`plan3d-pill-btn ${activeFloor === "all" ? "is-active" : ""}`}
            onClick={() => focusFloor("all", topView)}
          >
            Tout (3D)
          </button>
          {BUILDING_FLOORS_3D.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`plan3d-pill-btn ${activeFloor === f.id ? "is-active" : ""}`}
              onClick={() => focusFloor(f.id, topView)}
            >
              {f.shortLabel}
            </button>
          ))}
        </div>

        <div className="plan3d-pill-bar">
          <button
            type="button"
            className={`plan3d-pill-btn ${!topView ? "is-active" : ""}`}
            onClick={() => focusFloor(activeFloor, false)}
            title="Vue perspective 3D"
          >
            <Layers size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
            3D
          </button>
          <button
            type="button"
            className={`plan3d-pill-btn ${topView ? "is-active" : ""}`}
            onClick={() => focusFloor(activeFloor, true)}
            title="Vue de dessus"
          >
            <Eye size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
            Plan
          </button>
          <button
            type="button"
            className="plan3d-pill-btn"
            onClick={() => {
              setSelectedRoom(null);
              focusFloor("all", false);
            }}
            aria-label="Réinitialiser la caméra"
            title="Réinitialiser la caméra"
          >
            <RotateCcw size={14} style={{ verticalAlign: "middle" }} />
          </button>
          <InfoTip
            title="Navigation & légende du plan 3D"
            description="Maquette 3D établie d'après les plans d'évacuation MAS Lecourbe (RDC → 4e étage)."
            bullets={[
              "1 doigt / clic gauche : tourner autour du bâtiment",
              "Pincement / molette : zoomer",
              "2 doigts / clic droit : déplacer le plan",
              "Toucher / cliquer une pièce pour voir ses infos",
            ]}
          >
            <div className="row-wrap mt-2">
              {legendItems.map(([cat, color]) => (
                <span
                  key={cat}
                  className="badge"
                  style={{
                    background: `${color}22`,
                    color,
                    border: `1px solid ${color}40`,
                  }}
                >
                  {cat}
                </span>
              ))}
            </div>
          </InfoTip>
        </div>
      </div>

      {/* WebGL Canvas */}
      <div ref={containerRef} className="plan3d-canvas-wrap" aria-label="Plan 3D interactif de la MAS" />

      {/* Selected Room Card */}
      {selectedRoom ? (
        <div className="plan3d-room-card">
          <div className="row-between" style={{ alignItems: "flex-start" }}>
            <div style={{ minWidth: 0 }}>
              <div className="row-wrap" style={{ marginBottom: 4 }}>
                <span
                  className="badge"
                  style={{
                    background: `${CATEGORY_COLORS_3D[selectedRoom.category]}24`,
                    color: CATEGORY_COLORS_3D[selectedRoom.category],
                    border: `1px solid ${CATEGORY_COLORS_3D[selectedRoom.category]}45`,
                  }}
                >
                  {selectedRoom.code}
                </span>
                <span className="badge badge-soft">{selectedRoom.category}</span>
                <span className="muted small">
                  {BUILDING_FLOORS_3D.find((f) => f.id === selectedRoom.floorId)?.shortLabel}
                </span>
              </div>
              <strong style={{ fontSize: 15.5, display: "block" }}>{selectedRoom.name}</strong>
              {selectedRoom.note && (
                <span className="muted small" style={{ display: "block", marginTop: 2 }}>
                  {selectedRoom.note}
                </span>
              )}
            </div>
            <button
              type="button"
              className="icon-btn"
              style={{ width: 28, height: 28 }}
              onClick={() => setSelectedRoom(null)}
              aria-label="Fermer la fiche salle"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div className="plan3d-room-card" style={{ padding: "8px 14px" }}>
          <span className="muted small">
            {activeFloorCfg
              ? `${activeFloorCfg.label} — touchez une pièce pour ses détails`
              : "Vue 5 niveaux (RDC → 4e) — touchez une pièce ou choisissez un étage"}
          </span>
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { BUILDING_FLOORS_3D, CATEGORY_COLORS_3D } from "../data/building3d";

interface AmbientBuilding3DBackgroundProps {
  theme: "light" | "dark";
}

export function AmbientBuilding3DBackground({ theme }: AmbientBuilding3DBackgroundProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const width = container.clientWidth || window.innerWidth || 1024;
    const height = container.clientHeight || window.innerHeight || 768;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.5, 220);
    camera.position.set(0, 14, 56);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, theme === "dark" ? 0.85 : 1.05);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(theme === "dark" ? 0x7dd3fc : 0xe0f2fe, 0.9);
    keyLight.position.set(24, 34, 28);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x818cf8, 0.55);
    fillLight.position.set(-28, -10, -18);
    scene.add(fillLight);

    const buildingGroup = new THREE.Group();
    scene.add(buildingGroup);

    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];

    const isDark = theme === "dark";
    const slabColor = isDark ? 0x38bdf8 : 0x0284c7;
    const slabEdgeColor = isDark ? 0x7dd3fc : 0x0369a1;
    const roomHeightBase = 1.65;

    // Slight isometric tilt so all 5 floors read clearly in rotation
    buildingGroup.rotation.x = 0.08;
    buildingGroup.rotation.y = -0.62;

    for (const floor of BUILDING_FLOORS_3D) {
      const floorGroup = new THREE.Group();
      floorGroup.position.y = floor.y - 8;
      buildingGroup.add(floorGroup);

      // Translucent architectural floor slab
      const slabGeo = new THREE.BoxGeometry(floor.slabW, 0.24, floor.slabD);
      const slabMat = new THREE.MeshPhysicalMaterial({
        color: slabColor,
        transparent: true,
        opacity: isDark ? 0.14 : 0.12,
        roughness: 0.35,
        metalness: 0.1,
        depthWrite: false,
      });
      const slabMesh = new THREE.Mesh(slabGeo, slabMat);
      slabMesh.position.set(floor.slabX, -0.12, floor.slabZ);
      floorGroup.add(slabMesh);

      const slabEdges = new THREE.EdgesGeometry(slabGeo);
      const slabLineMat = new THREE.LineBasicMaterial({
        color: slabEdgeColor,
        transparent: true,
        opacity: isDark ? 0.44 : 0.36,
      });
      const slabWire = new THREE.LineSegments(slabEdges, slabLineMat);
      slabWire.position.copy(slabMesh.position);
      floorGroup.add(slabWire);

      disposableGeometries.push(slabGeo, slabEdges);
      disposableMaterials.push(slabMat, slabLineMat);

      // Translucent room prisms + fine architectural wireframes
      for (const room of floor.rooms) {
        const h = (room.height ?? 1) * roomHeightBase;
        const boxGeo = new THREE.BoxGeometry(Math.max(0.5, room.w - 0.16), h, Math.max(0.5, room.d - 0.16));
        const roomColor = new THREE.Color(CATEGORY_COLORS_3D[room.category]);
        const boxMat = new THREE.MeshStandardMaterial({
          color: roomColor,
          transparent: true,
          opacity: isDark ? 0.24 : 0.2,
          roughness: 0.45,
          metalness: 0.15,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(boxGeo, boxMat);
        mesh.position.set(room.x, h / 2, room.z);
        floorGroup.add(mesh);

        const edges = new THREE.EdgesGeometry(boxGeo);
        const lineMat = new THREE.LineBasicMaterial({
          color: roomColor,
          transparent: true,
          opacity: isDark ? 0.38 : 0.3,
        });
        const wire = new THREE.LineSegments(edges, lineMat);
        wire.position.copy(mesh.position);
        floorGroup.add(wire);

        disposableGeometries.push(boxGeo, edges);
        disposableMaterials.push(boxMat, lineMat);
      }
    }

    const fitCamera = () => {
      const w = container.clientWidth || window.innerWidth || 1024;
      const h = container.clientHeight || window.innerHeight || 768;
      camera.aspect = w / h;
      const portraitFactor = w < h ? 1.38 : 1;
      camera.position.set(0, 13 * portraitFactor, 54 * portraitFactor);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    fitCamera();

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;
      buildingGroup.rotation.y += dt * 0.14;
      buildingGroup.position.y = Math.sin(elapsed * 0.45) * 0.45;
      renderer.render(scene, camera);
    };

    // Always render initial frame immediately
    renderer.render(scene, camera);

    const startLoop = () => {
      if (prefersReducedMotion || document.hidden || rafId) return;
      lastTime = performance.now();
      const tick = (now: number) => {
        if (document.hidden) {
          rafId = 0;
          return;
        }
        renderFrame(now);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startLoop();
    };

    window.addEventListener("resize", fitCamera);
    document.addEventListener("visibilitychange", onVisibility);
    startLoop();

    return () => {
      stopLoop();
      window.removeEventListener("resize", fitCamera);
      document.removeEventListener("visibilitychange", onVisibility);
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theme]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%" }} aria-hidden="true" />;
}

export default AmbientBuilding3DBackground;

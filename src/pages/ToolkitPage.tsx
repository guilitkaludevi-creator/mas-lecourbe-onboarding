import { Suspense, lazy, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Laptop,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
} from "lucide-react";
import { InfoTip } from "../components/InfoTip";
import {
  DEFAULT_CONTACTS,
  FLOOR_PLANS,
  GLOSSARY,
  MEETINGS,
  PRACTICAL_INFOS,
  ROUTING_GUIDE,
  SOFTWARE_GUIDES,
  STAFFING_THRESHOLDS,
} from "../data/masKnowledge";
import type { MasContact } from "../types/models";

const BuildingPlan3D = lazy(() => import("../components/BuildingPlan3D"));

interface ToolkitPageProps {
  contacts: MasContact[];
  isLiveSync: boolean;
}

type ToolkitTab = "logiciels" | "plan" | "reunions" | "contacts";

export function ToolkitPage({ contacts, isLiveSync }: ToolkitPageProps) {
  const [tab, setTab] = useState<ToolkitTab>("plan");
  const [openSoftwareId, setOpenSoftwareId] = useState<string>("");
  const [showThresholds, setShowThresholds] = useState(false);
  const [planView, setPlanView] = useState<"3d" | "list">("3d");
  const [floorId, setFloorId] = useState<string>("rdc");
  const [roomSearch, setRoomSearch] = useState("");
  const [meetingFilter, setMeetingFilter] = useState<string>("Toutes");
  const [glossarySearch, setGlossarySearch] = useState("");

  const activeFloor = FLOOR_PLANS.find((f) => f.id === floorId) || FLOOR_PLANS[1];

  const filteredRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    if (!q) return activeFloor.rooms;
    return FLOOR_PLANS.flatMap((fl) =>
      fl.rooms.map((rm) => ({ ...rm, floorLabel: fl.shortLabel }))
    ).filter(
      (rm) =>
        rm.name.toLowerCase().includes(q) ||
        rm.code.toLowerCase().includes(q) ||
        (rm.note || "").toLowerCase().includes(q)
    );
  }, [activeFloor, roomSearch]);

  const filteredMeetings = MEETINGS.filter(
    (m) => meetingFilter === "Toutes" || m.frequency === meetingFilter
  );

  const displayContacts =
    contacts.length > 0
      ? contacts
      : DEFAULT_CONTACTS.map((c, i) => ({ ...c, id: `default-${i}` }));

  const filteredGlossary = useMemo(() => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return GLOSSARY;
    return GLOSSARY.filter(
      (g) =>
        g.acronym.toLowerCase().includes(q) ||
        g.full.toLowerCase().includes(q) ||
        g.definition.toLowerCase().includes(q)
    );
  }, [glossarySearch]);

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div>
        <span className="eyebrow">Repères opérationnels</span>
        <div className="title-row">
          <h1 className="page-title">Outils &amp; Plan 3D</h1>
          <InfoTip
            title="Contenu de la boîte à outils"
            description="Retrouvez le plan 3D interactif de la MAS (RDC → 4e), les guides logiciels pas-à-pas, le planning des réunions et les contacts."
          />
        </div>
      </div>

      <div className="segmented" role="tablist" aria-label="Catégories boîte à outils">
        <button type="button" className={tab === "plan" ? "is-active" : ""} onClick={() => setTab("plan")}>
          Plan 3D
        </button>
        <button type="button" className={tab === "logiciels" ? "is-active" : ""} onClick={() => setTab("logiciels")}>
          Logiciels
        </button>
        <button type="button" className={tab === "reunions" ? "is-active" : ""} onClick={() => setTab("reunions")}>
          Réunions
        </button>
        <button type="button" className={tab === "contacts" ? "is-active" : ""} onClick={() => setTab("contacts")}>
          Contacts
        </button>
      </div>

      {tab === "plan" && (
        <div className="stack">
          <div className="row-between" style={{ flexWrap: "wrap", gap: 10 }}>
            <div style={{ position: "relative", flex: "1 1 240px" }}>
              <Search
                size={18}
                style={{
                  position: "absolute",
                  left: 14,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-tertiary)",
                  pointerEvents: "none",
                }}
              />
              <input
                type="search"
                className="input"
                style={{ paddingLeft: 42 }}
                placeholder="Chercher salle ou numéro (155, Snoezelen, 403…)"
                value={roomSearch}
                onChange={(e) => setRoomSearch(e.target.value)}
              />
            </div>

            <div className="segmented" style={{ width: 170, flexShrink: 0 }}>
              <button
                type="button"
                className={planView === "3d" ? "is-active" : ""}
                onClick={() => setPlanView("3d")}
              >
                Vue 3D
              </button>
              <button
                type="button"
                className={planView === "list" ? "is-active" : ""}
                onClick={() => setPlanView("list")}
              >
                Liste
              </button>
            </div>
          </div>

          {planView === "3d" ? (
            <Suspense
              fallback={
                <div className="glass-panel" style={{ padding: 48, textAlign: "center" }}>
                  <span className="muted">Chargement du plan 3D…</span>
                </div>
              }
            >
              <BuildingPlan3D searchQuery={roomSearch} />
            </Suspense>
          ) : (
            <div className="stack">
              {!roomSearch.trim() && (
                <div className="chip-row scroll-x">
                  {FLOOR_PLANS.map((fl) => (
                    <button
                      key={fl.id}
                      type="button"
                      className={`chip ${floorId === fl.id ? "is-active" : ""}`}
                      onClick={() => setFloorId(fl.id)}
                    >
                      {fl.shortLabel}
                    </button>
                  ))}
                </div>
              )}

              <div className="glass-panel" style={{ padding: 18 }}>
                <div className="row-between" style={{ marginBottom: 12 }}>
                  <h2 className="section-title" style={{ margin: 0 }}>
                    {roomSearch.trim() ? `Résultats (${filteredRooms.length})` : activeFloor.label}
                  </h2>
                  {!roomSearch.trim() && (
                    <InfoTip title={activeFloor.label} description={activeFloor.subtitle} />
                  )}
                </div>

                <div className="cards-grid">
                  {filteredRooms.map((room, i) => {
                    const floorBadge = "floorLabel" in room ? (room as { floorLabel: string }).floorLabel : undefined;
                    return (
                      <div
                        key={`${room.code}-${room.name}-${i}`}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 10,
                          padding: 12,
                          borderRadius: 15,
                          background: "var(--glass-chip)",
                          border: "1px solid var(--glass-border-subtle)",
                        }}
                      >
                        <div className="row" style={{ gap: 10, minWidth: 0 }}>
                          <span
                            style={{
                              minWidth: 50,
                              padding: "5px 8px",
                              borderRadius: 11,
                              background: "rgba(10,132,255,0.14)",
                              color: "var(--accent-strong)",
                              fontWeight: 700,
                              fontSize: 12.5,
                              textAlign: "center",
                              flexShrink: 0,
                            }}
                          >
                            {room.code}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ fontSize: 14, display: "block" }}>{room.name}</strong>
                            <span className="muted small">
                              {room.category}
                              {floorBadge ? ` · ${floorBadge}` : ""}
                              {room.side ? ` · ${room.side}` : ""}
                            </span>
                          </div>
                        </div>
                        {room.note && <InfoTip title={`${room.code} — ${room.name}`} description={room.note} />}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "logiciels" && (
        <div className="stack">
          {SOFTWARE_GUIDES.map((sw) => {
            const expanded = openSoftwareId === sw.id;
            return (
              <div key={sw.id} className="glass-panel" style={{ overflow: "hidden" }}>
                <div className="row-between" style={{ padding: "14px 16px" }}>
                  <button
                    type="button"
                    className="row pressable"
                    style={{ gap: 12, minWidth: 0, flex: 1, textAlign: "left" }}
                    onClick={() => setOpenSoftwareId(expanded ? "" : sw.id)}
                    aria-expanded={expanded}
                  >
                    <div
                      className="icon-tile"
                      style={{ background: sw.accent, width: 38, height: 38, borderRadius: 12 }}
                    >
                      <Laptop size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="row-wrap" style={{ gap: 6 }}>
                        <strong style={{ fontSize: 15.5 }}>{sw.name}</strong>
                        <span className="badge" style={{ background: `${sw.accent}1f`, color: sw.accent }}>
                          {sw.badge}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="row" style={{ gap: 6 }}>
                    <InfoTip
                      title={sw.name}
                      description={sw.summary}
                      bullets={[
                        ...(sw.loginFormat ? [`Identifiant : ${sw.loginFormat}`] : []),
                        ...(sw.highlights || []),
                      ]}
                      warning={sw.warning}
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 32, height: 32 }}
                      onClick={() => setOpenSoftwareId(expanded ? "" : sw.id)}
                      aria-label={expanded ? "Réduire" : "Déplier"}
                    >
                      {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div
                    className="stack-sm"
                    style={{
                      padding: "12px 16px 16px",
                      borderTop: "1px solid var(--glass-border-subtle)",
                    }}
                  >
                    {sw.url && (
                      <a
                        href={sw.url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-glass btn-sm"
                        style={{ alignSelf: "flex-start" }}
                      >
                        Ouvrir {sw.url} <ExternalLink size={14} />
                      </a>
                    )}
                    {sw.steps.map((st, idx) => (
                      <div
                        key={st.title}
                        style={{
                          display: "flex",
                          gap: 12,
                          padding: "10px 12px",
                          borderRadius: 14,
                          background: "var(--glass-chip)",
                          border: "1px solid var(--glass-border-subtle)",
                        }}
                      >
                        <span
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: "50%",
                            background: `${sw.accent}24`,
                            color: sw.accent,
                            fontWeight: 700,
                            fontSize: 12,
                            display: "grid",
                            placeItems: "center",
                            flexShrink: 0,
                          }}
                        >
                          {idx + 1}
                        </span>
                        <div>
                          <strong style={{ fontSize: 14, display: "block" }}>{st.title}</strong>
                          <span className="muted small">{st.detail}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Collapsible Staffing Thresholds */}
          <div className="glass-panel" style={{ overflow: "hidden" }}>
            <button
              type="button"
              className="row-between pressable"
              style={{ width: "100%", padding: "14px 16px", textAlign: "left" }}
              onClick={() => setShowThresholds((v) => !v)}
              aria-expanded={showThresholds}
            >
              <div className="row" style={{ gap: 10 }}>
                <ShieldCheck size={18} style={{ color: "var(--accent)" }} />
                <strong style={{ fontSize: 15.5 }}>Seuils d'effectifs minimaux (Hublo)</strong>
              </div>
              {showThresholds ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>
            {showThresholds && (
              <div style={{ padding: "0 16px 16px" }}>
                <div className="table-wrap">
                  <table className="clean-table">
                    <thead>
                      <tr>
                        <th>Période</th>
                        <th>Catégorie</th>
                        <th>Secteur</th>
                        <th>Minimum</th>
                      </tr>
                    </thead>
                    <tbody>
                      {STAFFING_THRESHOLDS.map((row) => (
                        <tr key={`${row.period}-${row.category}-${row.sector}`}>
                          <td><strong>{row.period}</strong></td>
                          <td>{row.category}</td>
                          <td>{row.sector}</td>
                          <td>{row.minimum}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "reunions" && (
        <div className="stack">
          <div className="chip-row scroll-x">
            {["Toutes", "Journalière", "Hebdomadaire", "Cycle 3 sem.", "Mensuelle", "Trimestrielle"].map(
              (freq) => (
                <button
                  key={freq}
                  type="button"
                  className={`chip ${meetingFilter === freq ? "is-active" : ""}`}
                  onClick={() => setMeetingFilter(freq)}
                >
                  {freq}
                </button>
              )
            )}
          </div>

          <div className="cards-grid cols-3">
            {filteredMeetings.map((m) => (
              <div key={m.id} className="glass-panel" style={{ padding: 16 }}>
                <div className="compact-card-head" style={{ alignItems: "flex-start" }}>
                  <strong style={{ fontSize: 15, lineHeight: 1.25 }}>{m.title}</strong>
                  <InfoTip
                    title={m.title}
                    description={m.purpose}
                    bullets={[`Participants : ${m.participants}`, `Lieu : ${m.location}`]}
                  />
                </div>
                <div className="row-wrap mt-2">
                  <span className="badge badge-soft">{m.frequency}</span>
                </div>
                <div className="stack-sm mt-2 muted small">
                  <span className="row" style={{ gap: 6 }}>
                    <Clock size={13} /> {m.day} · {m.time}
                  </span>
                  <span className="row" style={{ gap: 6 }}>
                    <MapPin size={13} /> {m.location}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "contacts" && (
        <div className="stack" style={{ gap: 20 }}>
          <section>
            <h2 className="section-title">Qui contacter ?</h2>
            <div className="cards-grid cols-3">
              {ROUTING_GUIDE.map((item) => (
                <div key={item.id} className="glass-panel" style={{ padding: 15 }}>
                  <div className="compact-card-head">
                    <strong style={{ fontSize: 14.5, color: item.accent }}>{item.topic}</strong>
                    <InfoTip
                      title={item.topic}
                      description={item.note}
                      bullets={[item.primary, ...(item.secondary ? [item.secondary] : [])]}
                    />
                  </div>
                  <div className="small mt-1" style={{ fontWeight: 600 }}>
                    {item.primary}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <h2 className="section-title" style={{ margin: 0 }}>Annuaire par fonction</h2>
              {!isLiveSync && (
                <InfoTip
                  title="Numéros internes protégés"
                  description="Par confidentialité RGPD, les téléphones et emails réels sont stockés dans Firestore et accessibles uniquement après connexion."
                  label="Info"
                />
              )}
            </div>
            <div className="cards-grid">
              {displayContacts.map((c) => (
                <div key={c.id} className="glass-panel" style={{ padding: 15 }}>
                  <div className="compact-card-head" style={{ alignItems: "flex-start" }}>
                    <div>
                      <strong style={{ fontSize: 14.5 }}>{c.roleTitle}</strong>
                      <span className="muted small" style={{ display: "block" }}>
                        {c.location}
                      </span>
                    </div>
                    <div className="row" style={{ gap: 6 }}>
                      <span className="badge badge-soft">{c.department}</span>
                      <InfoTip title={c.roleTitle} bullets={[`Disponibilité : ${c.availability}`, `Lieu : ${c.location}`]} />
                    </div>
                  </div>
                  <div className="row-wrap mt-2 small">
                    <span className="row" style={{ gap: 6 }}>
                      <Phone size={13} style={{ color: "var(--accent)" }} />
                      {c.phone.startsWith("0") || c.phone.startsWith("+") ? (
                        <a href={`tel:${c.phone.replace(/\s+/g, "")}`} style={{ color: "var(--accent)" }}>
                          {c.phone}
                        </a>
                      ) : (
                        <span className="muted">{c.phone}</span>
                      )}
                    </span>
                    {c.email && (
                      <span className="row" style={{ gap: 6 }}>
                        <Mail size={13} style={{ color: "var(--accent)" }} />
                        {c.email.includes("@") ? (
                          <a href={`mailto:${c.email}`} style={{ color: "var(--accent)" }}>
                            {c.email}
                          </a>
                        ) : (
                          <span className="muted">{c.email}</span>
                        )}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h2 className="section-title">Vie pratique</h2>
            <div className="row-wrap">
              {PRACTICAL_INFOS.map((info) => (
                <InfoTip key={info.title} title={info.title} description={info.detail} label={info.title} size="md" />
              ))}
            </div>
          </section>

          <section>
            <h2 className="section-title">Glossaire des sigles</h2>
            <input
              type="search"
              className="input"
              placeholder="Rechercher un sigle (FEI, DAR, DLU, MDRA…)"
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              style={{ marginBottom: 12 }}
            />
            <div className="cards-grid cols-3">
              {filteredGlossary.map((g) => (
                <div key={g.acronym} className="glass-panel" style={{ padding: 13 }}>
                  <div className="compact-card-head">
                    <strong style={{ fontSize: 15, color: "var(--accent-strong)" }}>{g.acronym}</strong>
                    <InfoTip title={`${g.acronym} — ${g.full}`} description={g.definition} />
                  </div>
                  <div className="muted small" style={{ marginTop: 3 }}>{g.full}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

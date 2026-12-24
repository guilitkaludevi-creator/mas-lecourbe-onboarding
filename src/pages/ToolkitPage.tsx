import { useMemo, useState } from "react";
import {
  AlertTriangle,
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

interface ToolkitPageProps {
  contacts: MasContact[];
  isLiveSync: boolean;
}

type ToolkitTab = "logiciels" | "plan" | "reunions" | "contacts";

export function ToolkitPage({ contacts, isLiveSync }: ToolkitPageProps) {
  const [tab, setTab] = useState<ToolkitTab>("logiciels");
  const [openSoftwareId, setOpenSoftwareId] = useState<string>("outlook");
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
        <h1 className="page-title">Boîte à outils MAS</h1>
        <p className="page-subtitle">
          Guides logiciels pas-à-pas, plan des locaux du sous-sol au 4e étage, réunions et contacts
          essentiels du Centre Lecourbe.
        </p>
      </div>

      <div className="segmented" role="tablist" aria-label="Catégories boîte à outils">
        <button
          type="button"
          className={tab === "logiciels" ? "is-active" : ""}
          onClick={() => setTab("logiciels")}
        >
          Logiciels
        </button>
        <button
          type="button"
          className={tab === "plan" ? "is-active" : ""}
          onClick={() => setTab("plan")}
        >
          Plan
        </button>
        <button
          type="button"
          className={tab === "reunions" ? "is-active" : ""}
          onClick={() => setTab("reunions")}
        >
          Réunions
        </button>
        <button
          type="button"
          className={tab === "contacts" ? "is-active" : ""}
          onClick={() => setTab("contacts")}
        >
          Contacts
        </button>
      </div>

      {tab === "logiciels" && (
        <div className="stack">
          {SOFTWARE_GUIDES.map((sw) => {
            const expanded = openSoftwareId === sw.id;
            return (
              <div key={sw.id} className="glass-panel" style={{ overflow: "hidden" }}>
                <button
                  type="button"
                  className="row-between pressable"
                  style={{ width: "100%", padding: 18, textAlign: "left" }}
                  onClick={() => setOpenSoftwareId(expanded ? "" : sw.id)}
                  aria-expanded={expanded}
                >
                  <div className="row" style={{ gap: 12, minWidth: 0 }}>
                    <div
                      className="icon-tile"
                      style={{ background: sw.accent, width: 40, height: 40, borderRadius: 13 }}
                    >
                      <Laptop size={19} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="row-wrap">
                        <strong style={{ fontSize: 16 }}>{sw.name}</strong>
                        <span
                          className="badge"
                          style={{ background: `${sw.accent}1f`, color: sw.accent }}
                        >
                          {sw.badge}
                        </span>
                      </div>
                      <span className="muted small">{sw.summary}</span>
                    </div>
                  </div>
                  {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>

                {expanded && (
                  <div
                    className="stack-sm"
                    style={{
                      padding: "0 18px 18px",
                      borderTop: "1px solid var(--glass-border-subtle)",
                      paddingTop: 14,
                    }}
                  >
                    {sw.loginFormat && (
                      <div className="banner is-info">
                        <span>
                          <strong>Format identifiant :</strong> {sw.loginFormat}
                        </span>
                      </div>
                    )}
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
                    <div className="stack-sm mt-1">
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
                    {sw.highlights && (
                      <div className="row-wrap mt-1">
                        {sw.highlights.map((h) => (
                          <span key={h} className="badge badge-soft">
                            {h}
                          </span>
                        ))}
                      </div>
                    )}
                    {sw.warning && (
                      <div className="banner mt-1">
                        <span className="row" style={{ gap: 8 }}>
                          <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                          <span>{sw.warning}</span>
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Staffing Thresholds Table */}
          <div className="glass-panel" style={{ padding: 18 }}>
            <div className="row" style={{ gap: 8, marginBottom: 10 }}>
              <ShieldCheck size={18} style={{ color: "var(--accent)" }} />
              <strong style={{ fontSize: 16 }}>
                Seuils d'effectifs minimaux (procédure Hublo)
              </strong>
            </div>
            <div className="table-wrap">
              <table className="clean-table">
                <thead>
                  <tr>
                    <th>Période</th>
                    <th>Catégorie</th>
                    <th>Secteur</th>
                    <th>Minimum requis</th>
                  </tr>
                </thead>
                <tbody>
                  {STAFFING_THRESHOLDS.map((row) => (
                    <tr key={`${row.period}-${row.category}-${row.sector}`}>
                      <td>
                        <strong>{row.period}</strong>
                      </td>
                      <td>{row.category}</td>
                      <td>{row.sector}</td>
                      <td>{row.minimum}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === "plan" && (
        <div className="stack">
          <div style={{ position: "relative" }}>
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
              placeholder="Chercher une salle ou un numéro (ex : Snoezelen, 155, 403, baignoire…)"
              value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
            />
          </div>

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
            <h2 className="section-title" style={{ marginBottom: 4 }}>
              {roomSearch.trim() ? `Résultats dans tout le bâtiment (${filteredRooms.length})` : activeFloor.label}
            </h2>
            {!roomSearch.trim() && (
              <p className="muted small" style={{ marginTop: 0, marginBottom: 14 }}>
                {activeFloor.subtitle}
              </p>
            )}

            <div className="cards-grid">
              {filteredRooms.map((room, i) => {
                const floorBadge = "floorLabel" in room ? (room as { floorLabel: string }).floorLabel : undefined;
                return (
                  <div
                    key={`${room.code}-${room.name}-${i}`}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 12,
                      padding: 12,
                      borderRadius: 15,
                      background: "var(--glass-chip)",
                      border: "1px solid var(--glass-border-subtle)",
                    }}
                  >
                    <span
                      style={{
                        minWidth: 52,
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
                      <strong style={{ fontSize: 14.5, display: "block" }}>{room.name}</strong>
                      <div className="row-wrap mt-1">
                        <span className="badge badge-soft">{room.category}</span>
                        {room.side && <span className="muted small">Côté {room.side}</span>}
                        {floorBadge && <span className="muted small">{floorBadge}</span>}
                      </div>
                      {room.note && (
                        <span className="muted small" style={{ display: "block", marginTop: 4 }}>
                          {room.note}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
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

          <div className="cards-grid">
            {filteredMeetings.map((m) => (
              <div key={m.id} className="glass-panel" style={{ padding: 18 }}>
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <strong style={{ fontSize: 16 }}>{m.title}</strong>
                  <span className="badge badge-soft">{m.frequency}</span>
                </div>
                <div className="row-wrap mt-2 muted small">
                  <span className="row" style={{ gap: 5 }}>
                    <Clock size={14} /> {m.day} · {m.time}
                  </span>
                  <span className="row" style={{ gap: 5 }}>
                    <MapPin size={14} /> {m.location}
                  </span>
                </div>
                <p style={{ margin: "10px 0 8px", fontSize: 14, color: "var(--text-secondary)" }}>
                  {m.purpose}
                </p>
                <span className="muted small">
                  <strong>Participants :</strong> {m.participants}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "contacts" && (
        <div className="stack" style={{ gap: 20 }}>
          {/* Routing guide */}
          <section>
            <h2 className="section-title">Qui contacter selon votre besoin ?</h2>
            <div className="cards-grid cols-3">
              {ROUTING_GUIDE.map((item) => (
                <div key={item.id} className="glass-panel" style={{ padding: 16 }}>
                  <strong style={{ fontSize: 15, color: item.accent, display: "block" }}>
                    {item.topic}
                  </strong>
                  <div className="stack-sm mt-2" style={{ fontSize: 13.5 }}>
                    <span>
                      <strong>{item.primary}</strong>
                    </span>
                    {item.secondary && <span className="muted">{item.secondary}</span>}
                    <span className="muted small">{item.note}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Directory */}
          <section>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <h2 className="section-title" style={{ margin: 0 }}>
                Annuaire interne par fonction
              </h2>
              {!isLiveSync && (
                <span className="badge badge-soft">Connectez-vous pour les numéros réels</span>
              )}
            </div>
            <div className="cards-grid">
              {displayContacts.map((c) => (
                <div key={c.id} className="glass-panel" style={{ padding: 16 }}>
                  <div className="row-between" style={{ alignItems: "flex-start" }}>
                    <div>
                      <strong style={{ fontSize: 15 }}>{c.roleTitle}</strong>
                      <span className="muted small" style={{ display: "block" }}>
                        {c.location} · {c.availability}
                      </span>
                    </div>
                    <span className="badge badge-soft">{c.department}</span>
                  </div>
                  <div className="row-wrap mt-2 small">
                    <span className="row" style={{ gap: 6 }}>
                      <Phone size={14} style={{ color: "var(--accent)" }} />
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
                        <Mail size={14} style={{ color: "var(--accent)" }} />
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

          {/* Practical info */}
          <section>
            <h2 className="section-title">Vie pratique sur site</h2>
            <div className="cards-grid">
              {PRACTICAL_INFOS.map((info) => (
                <div key={info.title} className="glass-panel" style={{ padding: 16 }}>
                  <strong style={{ fontSize: 15, display: "block", marginBottom: 6 }}>
                    {info.title}
                  </strong>
                  <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                    {info.detail}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Glossary */}
          <section>
            <h2 className="section-title">Glossaire des sigles MAS</h2>
            <input
              type="search"
              className="input"
              placeholder="Rechercher un sigle (ex : FEI, DAR, DLU, MDRA, RPPS…)"
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              style={{ marginBottom: 12 }}
            />
            <div className="cards-grid">
              {filteredGlossary.map((g) => (
                <div key={g.acronym} className="glass-panel" style={{ padding: 15 }}>
                  <div className="row-between">
                    <strong style={{ fontSize: 15, color: "var(--accent-strong)" }}>
                      {g.acronym}
                    </strong>
                    <span className="badge badge-soft">{g.category}</span>
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 4 }}>{g.full}</div>
                  <p className="muted small" style={{ margin: "4px 0 0" }}>
                    {g.definition}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

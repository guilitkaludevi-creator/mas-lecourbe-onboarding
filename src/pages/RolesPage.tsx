import { useMemo, useState } from "react";
import { ChevronRight, MapPin, Search } from "lucide-react";
import { RoleIcon } from "../components/RoleIcon";
import { JOB_ROLES, ROLE_FAMILIES } from "../data/roles";

interface RolesPageProps {
  checkedItems: string[];
  onOpenRole: (roleId: string) => void;
}

export function RolesPage({ checkedItems, onOpenRole }: RolesPageProps) {
  const [family, setFamily] = useState<(typeof ROLE_FAMILIES)[number]>("Toutes");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return JOB_ROLES.filter((role) => {
      if (family !== "Toutes" && role.family !== family) return false;
      if (!q) return true;
      return (
        role.title.toLowerCase().includes(q) ||
        role.shortLabel.toLowerCase().includes(q) ||
        role.summary.toLowerCase().includes(q) ||
        role.keyTools.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [family, query]);

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div>
        <span className="eyebrow">Boîte à outils par poste</span>
        <h1 className="page-title">Fiches de prise de poste</h1>
        <p className="page-subtitle">
          Sélectionnez un métier pour ouvrir son parcours d'intégration complet, ses horaires,
          logiciels, réunions et sa checklist interactive.
        </p>
      </div>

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
          placeholder="Filtrer par poste ou outil (IDE, NetVie, Ergothérapeute, ASR…)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="chip-row scroll-x">
        {ROLE_FAMILIES.map((fam) => (
          <button
            key={fam}
            type="button"
            className={`chip ${family === fam ? "is-active" : ""}`}
            onClick={() => setFamily(fam)}
          >
            {fam}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel" style={{ padding: 28, textAlign: "center" }}>
          <strong>Aucune fiche ne correspond à votre recherche.</strong>
          <p className="muted mt-1">Essayez un autre mot-clé ou la catégorie « Toutes ».</p>
        </div>
      ) : (
        <div className="cards-grid cols-3">
          {filtered.map((role) => {
            const done = role.checklist.filter((c) => checkedItems.includes(c.id)).length;
            const total = role.checklist.length;
            const pct = total ? Math.round((done / total) * 100) : 0;

            return (
              <button
                key={role.id}
                type="button"
                className="glass-panel role-card pressable"
                onClick={() => onOpenRole(role.id)}
              >
                <div className="row-between" style={{ width: "100%" }}>
                  <div className="icon-tile" style={{ background: role.colorAccent }}>
                    <RoleIcon name={role.iconName} size={20} />
                  </div>
                  <span className="badge badge-soft">{role.family}</span>
                </div>

                <div>
                  <strong style={{ fontSize: 16, display: "block", lineHeight: 1.25 }}>
                    {role.title}
                  </strong>
                  <p
                    className="muted small"
                    style={{
                      margin: "6px 0 0",
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {role.summary}
                  </p>
                </div>

                <div className="row muted small" style={{ gap: 6 }}>
                  <MapPin size={13} style={{ flexShrink: 0 }} />
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {role.location}
                  </span>
                </div>

                <div style={{ marginTop: "auto", width: "100%" }}>
                  <div className="row-between small" style={{ marginBottom: 6 }}>
                    <span className="muted">
                      Checklist : {done}/{total}
                    </span>
                    <strong style={{ color: role.colorAccent }}>{pct}%</strong>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${pct}%`, background: role.colorAccent }}
                    />
                  </div>
                  <div
                    className="row small mt-2"
                    style={{ color: "var(--accent)", fontWeight: 600, gap: 4 }}
                  >
                    Ouvrir la fiche <ChevronRight size={15} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

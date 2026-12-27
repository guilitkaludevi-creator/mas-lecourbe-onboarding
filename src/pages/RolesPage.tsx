import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import { RoleIcon } from "../components/RoleIcon";
import { InfoTip } from "../components/InfoTip";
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
        <div className="title-row">
          <h1 className="page-title">Fiches métiers</h1>
          <InfoTip
            title="Comment utiliser les fiches ?"
            description="Chaque fiche regroupe la checklist interactive (Avant J1 → Mois 1), les horaires, les logiciels clés, les réunions et les vigilances terrain."
          />
        </div>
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
          placeholder="Filtrer par poste ou outil…"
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
          <strong>Aucune fiche trouvée.</strong>
        </div>
      ) : (
        <div className="cards-grid cols-3">
          {filtered.map((role) => {
            const done = role.checklist.filter((c) => checkedItems.includes(c.id)).length;
            const total = role.checklist.length;
            const pct = total ? Math.round((done / total) * 100) : 0;

            return (
              <div
                key={role.id}
                className="glass-panel role-card pressable"
                role="button"
                tabIndex={0}
                onClick={() => onOpenRole(role.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpenRole(role.id);
                  }
                }}
              >
                <div className="compact-card-head">
                  <div className="row" style={{ gap: 10 }}>
                    <div className="icon-tile" style={{ background: role.colorAccent, width: 38, height: 38, borderRadius: 12 }}>
                      <RoleIcon name={role.iconName} size={19} />
                    </div>
                    <span className="badge badge-soft">{role.family}</span>
                  </div>
                  <InfoTip
                    title={role.title}
                    description={role.summary}
                    bullets={[`Lieu : ${role.location}`, `Outils : ${role.keyTools.join(", ")}`]}
                  />
                </div>

                <strong style={{ fontSize: 15.5, lineHeight: 1.25 }}>{role.title}</strong>

                <div style={{ marginTop: "auto", width: "100%" }}>
                  <div className="row-between small" style={{ marginBottom: 6 }}>
                    <span className="muted">
                      {done}/{total} étapes
                    </span>
                    <strong style={{ color: role.colorAccent }}>{pct}%</strong>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%`, background: role.colorAccent }} />
                  </div>
                  <div className="row small mt-2" style={{ color: "var(--accent)", fontWeight: 600, gap: 4 }}>
                    Ouvrir <ChevronRight size={15} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

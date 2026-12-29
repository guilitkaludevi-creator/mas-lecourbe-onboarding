import { ArrowRight, Briefcase, Building2, ClipboardCheck, Compass, FileText, HeartHandshake, Sparkles } from "lucide-react";
import { ProgressRing } from "../components/ProgressRing";
import { RoleIcon } from "../components/RoleIcon";
import { InfoTip } from "../components/InfoTip";
import { JOB_ROLES } from "../data/roles";
import { PUBLIC_DEFINITIONS, STRUCTURE_DEVICES } from "../data/masKnowledge";
import type { NavTab, OnboardingCase } from "../types/models";

interface HomePageProps {
  selectedRoleId: string;
  onSelectRoleId: (id: string) => void;
  checkedItems: string[];
  cases: OnboardingCase[];
  onOpenRole: (id: string) => void;
  onNavigate: (tab: NavTab) => void;
}

export function HomePage({
  selectedRoleId,
  onSelectRoleId,
  checkedItems,
  cases,
  onOpenRole,
  onNavigate,
}: HomePageProps) {
  const myRole = JOB_ROLES.find((r) => r.id === selectedRoleId) || JOB_ROLES[0];
  const myDone = myRole.checklist.filter((c) => checkedItems.includes(c.id)).length;
  const myPct = myRole.checklist.length ? Math.round((myDone / myRole.checklist.length) * 100) : 0;

  const activeCases = cases.filter((c) => c.status !== "archived");
  const totalTasks = activeCases.reduce((s, c) => s + c.totalTasks, 0);
  const doneTasks = activeCases.reduce((s, c) => s + c.doneTasks, 0);
  const blockedTasks = activeCases.reduce((s, c) => s + c.blockedTasks, 0);
  const globalPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

  return (
    <div className="stack" style={{ gap: 20 }}>
      {/* Hero Glass Card — clean & concise */}
      <section className="glass-strong hero-card">
        <div>
          <span className="eyebrow">
            <HeartHandshake size={14} /> Centre Lecourbe · Pôle Adulte
          </span>
          <div className="title-row">
            <h1 className="page-title">Bienvenue à la MAS.</h1>
            <InfoTip
              title="À propos du Pôle Adulte"
              description="Le Centre Lecourbe regroupe 77 places réparties sur 5 dispositifs (MAS, Accueil Temporaire, Accueil de Jour, MDRA, ATA)."
              bullets={[
                "Pôle Hébergement : 46 pl. MAS + 2 pl. temporaires",
                "Pôle Répit-Transition : 11 pl. AJ + 14 pl. MDRA + 4 pl. ATA",
              ]}
            />
          </div>
          <p className="page-subtitle">
            Votre espace d'intégration et de suivi des arrivées.
          </p>

          <div className="row-wrap mt-2">
            {PUBLIC_DEFINITIONS.map((def) => (
              <InfoTip
                key={def.term}
                title={def.term}
                description={def.definition}
                label={def.term}
              />
            ))}
          </div>

          <div className="row-wrap mt-3">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate("parcours")}
            >
              <Sparkles size={17} />
              Mon parcours d'arrivée
              <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-glass"
              onClick={() => onOpenRole(myRole.id)}
            >
              Ma fiche {myRole.shortLabel}
            </button>
          </div>
        </div>

        {/* Personal Progress Panel */}
        <div
          className="glass-panel"
          style={{
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div className="row" style={{ gap: 14 }}>
            <ProgressRing
              value={myPct}
              size={80}
              strokeWidth={8}
              color={myRole.colorAccent}
              label="Mon poste"
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <span className="muted small" style={{ display: "block" }}>
                Parcours actif
              </span>
              <strong style={{ fontSize: 16, display: "block", lineHeight: 1.25 }}>
                {myRole.shortLabel}
              </strong>
              <span className="muted small">
                {myDone} / {myRole.checklist.length} étapes
              </span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="home-role-select">Mon métier</label>
            <select
              id="home-role-select"
              className="select"
              value={myRole.id}
              onChange={(e) => onSelectRoleId(e.target.value)}
            >
              {JOB_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Compact KPIs */}
      <section className="kpi-grid">
        <div className="glass-panel kpi-card" style={{ background: "var(--kpi-blue-bg)", borderColor: "var(--kpi-blue-border)" }}>
          <div className="kpi-label">Fiches métiers</div>
          <div className="kpi-value">{JOB_ROLES.length}</div>
        </div>
        <div className="glass-panel kpi-card" style={{ background: "var(--kpi-teal-bg)", borderColor: "var(--kpi-teal-border)" }}>
          <div className="kpi-label">Places</div>
          <div className="kpi-value">77</div>
        </div>
        <div className="glass-panel kpi-card" style={{ background: "var(--kpi-indigo-bg)", borderColor: "var(--kpi-indigo-border)" }}>
          <div className="kpi-label">Arrivées</div>
          <div className="kpi-value">{activeCases.length}</div>
          <div className="muted small mt-1">{globalPct}% prêt</div>
        </div>
        <div
          className="glass-panel kpi-card"
          style={{
            background: blockedTasks > 0 ? "var(--kpi-red-bg)" : "var(--kpi-green-bg)",
            borderColor: blockedTasks > 0 ? "var(--kpi-red-border)" : "var(--kpi-green-border)",
          }}
        >
          <div className="kpi-label">Bloqués</div>
          <div className="kpi-value" style={{ color: blockedTasks > 0 ? "#dc2626" : "#059669" }}>
            {blockedTasks}
          </div>
        </div>
      </section>

      {/* Concise Quick Access */}
      <section>
        <h2 className="section-title">Accès rapide</h2>
        <div className="cards-grid cols-2">
          <button type="button" className="glass-panel quick-card pressable" onClick={() => onNavigate("metiers")}>
            <div className="row" style={{ gap: 12 }}>
              <div className="icon-tile" style={{ background: "linear-gradient(135deg,#0ea5e9,#2563eb)" }}>
                <Briefcase size={20} />
              </div>
              <div>
                <strong style={{ fontSize: 15.5, display: "block" }}>Parcours par métier</strong>
                <span className="muted small">15 fiches &amp; checklists</span>
              </div>
            </div>
          </button>

          <button type="button" className="glass-panel quick-card pressable" onClick={() => onNavigate("outils")}>
            <div className="row" style={{ gap: 12 }}>
              <div className="icon-tile" style={{ background: "linear-gradient(135deg,#0d9488,#0f766e)" }}>
                <Compass size={20} />
              </div>
              <div>
                <strong style={{ fontSize: 15.5, display: "block" }}>Outils &amp; Plan 3D</strong>
                <span className="muted small">Logiciels, locaux &amp; réunions</span>
              </div>
            </div>
          </button>

          <button type="button" className="glass-panel quick-card pressable" onClick={() => onNavigate("documents")}>
            <div className="row" style={{ gap: 12 }}>
              <div className="icon-tile" style={{ background: "linear-gradient(135deg,#7c3aed,#6d28d9)" }}>
                <FileText size={20} />
              </div>
              <div>
                <strong style={{ fontSize: 15.5, display: "block" }}>Documents utiles</strong>
                <span className="muted small">Livret d'accueil &amp; protocoles</span>
              </div>
            </div>
          </button>

          <button type="button" className="glass-panel quick-card pressable" onClick={() => onNavigate("suivi")}>
            <div className="row" style={{ gap: 12 }}>
              <div className="icon-tile" style={{ background: "linear-gradient(135deg,#6366f1,#4f46e5)" }}>
                <ClipboardCheck size={20} />
              </div>
              <div>
                <strong style={{ fontSize: 15.5, display: "block" }}>Suivi arrivées</strong>
                <span className="muted small">RH, DSI, Cadre &amp; Logistique</span>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* Featured Role Pills */}
      <section>
        <div className="row-between" style={{ marginBottom: 10 }}>
          <h2 className="section-title" style={{ margin: 0 }}>Postes clés</h2>
          <button
            type="button"
            className="small"
            style={{ color: "var(--accent)", fontWeight: 600 }}
            onClick={() => onNavigate("metiers")}
          >
            Tout voir ({JOB_ROLES.length})
          </button>
        </div>
        <div className="chip-row scroll-x">
          {JOB_ROLES.slice(0, 8).map((r) => (
            <button
              key={r.id}
              type="button"
              className="glass-panel chip pressable"
              style={{
                padding: "10px 14px",
                gap: 8,
                color: "var(--text-primary)",
                background: "var(--glass-surface)",
              }}
              onClick={() => onOpenRole(r.id)}
            >
              <span style={{ color: r.colorAccent, display: "grid", placeItems: "center" }}>
                <RoleIcon name={r.iconName} size={16} />
              </span>
              {r.shortLabel}
            </button>
          ))}
        </div>
      </section>

      {/* Compact Structure Overview with InfoTip */}
      <section className="cards-grid">
        {STRUCTURE_DEVICES.map((pole) => (
          <div key={pole.pole} className="glass-panel" style={{ padding: 18 }}>
            <div className="row" style={{ gap: 10, marginBottom: 12 }}>
              <div className="icon-tile" style={{ background: pole.color, width: 34, height: 34, borderRadius: 11 }}>
                <Building2 size={17} />
              </div>
              <strong style={{ fontSize: 15.5 }}>{pole.pole}</strong>
            </div>
            <div className="stack-sm">
              {pole.items.map((item) => (
                <div
                  key={item.name}
                  className="row-between"
                  style={{
                    padding: "10px 12px",
                    borderRadius: 14,
                    background: "var(--glass-chip)",
                    border: "1px solid var(--glass-border-subtle)",
                  }}
                >
                  <strong style={{ fontSize: 14 }}>{item.name}</strong>
                  <div className="row" style={{ gap: 8, flexShrink: 0 }}>
                    <span className="badge" style={{ background: `${pole.color}1e`, color: pole.color }}>
                      {item.places} pl.
                    </span>
                    <InfoTip title={item.name} description={item.detail} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

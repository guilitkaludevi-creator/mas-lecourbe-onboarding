import { ArrowRight, Briefcase, Building2, ClipboardCheck, Compass, HeartHandshake, Shield } from "lucide-react";
import { ProgressRing } from "../components/ProgressRing";
import { RoleIcon } from "../components/RoleIcon";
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
    <div className="stack" style={{ gap: 22 }}>
      {/* Hero Glass Card */}
      <section className="glass-strong hero-card">
        <div>
          <span className="eyebrow">
            <HeartHandshake size={14} /> Centre Lecourbe · Pôle Adulte
          </span>
          <h1 className="page-title">Bienvenue à la MAS.</h1>
          <p className="page-subtitle">
            Votre boîte à outils mobile et web pour réussir chaque prise de poste et coordonner
            simplement les arrivées entre RH, DSI, encadrement, logistique et qualité.
          </p>
          <div className="row-wrap mt-3">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenRole(myRole.id)}
            >
              Ouvrir ma fiche {myRole.shortLabel}
              <ArrowRight size={17} />
            </button>
            <button
              type="button"
              className="btn btn-glass"
              onClick={() => onNavigate("suivi")}
            >
              Suivi des arrivées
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
            gap: 14,
          }}
        >
          <div className="row" style={{ gap: 14 }}>
            <ProgressRing
              value={myPct}
              size={84}
              strokeWidth={8}
              color={myRole.colorAccent}
              label="Mon poste"
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <span className="muted small" style={{ display: "block" }}>
                Parcours sélectionné
              </span>
              <strong style={{ fontSize: 16, display: "block", lineHeight: 1.25 }}>
                {myRole.shortLabel}
              </strong>
              <span className="muted small">
                {myDone} / {myRole.checklist.length} étapes cochées
              </span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="home-role-select">Changer mon métier de référence</label>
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

      {/* Quick KPIs — Bento Glass (Admin V45 inspired) */}
      <section className="kpi-grid reveal-stagger">
        <div className="glass-panel kpi-card kpi-accent-blue">
          <div className="kpi-label">Fiches métiers</div>
          <div className="kpi-value">{JOB_ROLES.length}</div>
          <div className="muted small mt-1">Soins, éduc., rééduc., support</div>
        </div>
        <div className="glass-panel kpi-card kpi-accent-teal">
          <div className="kpi-label">Places Pôle Adulte</div>
          <div className="kpi-value">77</div>
          <div className="muted small mt-1">46+2+11+14+4 places</div>
        </div>
        <div className="glass-panel kpi-card kpi-accent-indigo">
          <div className="kpi-label">Arrivées suivies</div>
          <div className="kpi-value">{activeCases.length}</div>
          <div className="muted small mt-1 tabular-nums">Progression globale {globalPct}%</div>
        </div>
        <div
          className={`glass-panel kpi-card ${blockedTasks > 0 ? "kpi-accent-red" : "kpi-accent-green"}`}
        >
          <div className="kpi-label">Points bloqués</div>
          <div className="kpi-value" style={{ color: blockedTasks > 0 ? "#dc2626" : "#059669" }}>
            {blockedTasks}
          </div>
          <div className="muted small mt-1">{blockedTasks > 0 ? "À débloquer" : "Tout est fluide"}</div>
        </div>
      </section>

      {/* Quick Access */}
      <section>
        <h2 className="section-title">Accès rapide</h2>
        <div className="cards-grid cols-3 reveal-stagger">
          <button
            type="button"
            className="glass-panel quick-card pressable"
            onClick={() => onNavigate("metiers")}
          >
            <div className="icon-tile" style={{ background: "linear-gradient(135deg,#0ea5e9,#2563eb)" }}>
              <Briefcase size={20} />
            </div>
            <strong style={{ fontSize: 16 }}>Parcours par métier</strong>
            <span className="muted">
              Checklists Avant J1, Jour J, Semaine 1 et Mois 1 pour les 15 postes de la MAS.
            </span>
          </button>

          <button
            type="button"
            className="glass-panel quick-card pressable"
            onClick={() => onNavigate("outils")}
          >
            <div className="icon-tile" style={{ background: "linear-gradient(135deg,#0d9488,#0f766e)" }}>
              <Compass size={20} />
            </div>
            <strong style={{ fontSize: 16 }}>Logiciels, plans & réunions</strong>
            <span className="muted">
              Windows, Outlook, NetVie, NEXT, Ageval, plan RDC → 4e étage et contacts utiles.
            </span>
          </button>

          <button
            type="button"
            className="glass-panel quick-card pressable"
            onClick={() => onNavigate("suivi")}
          >
            <div className="icon-tile" style={{ background: "linear-gradient(135deg,#6366f1,#4f46e5)" }}>
              <ClipboardCheck size={20} />
            </div>
            <strong style={{ fontSize: 16 }}>Tableau cadre & intervenants</strong>
            <span className="muted">
              Suivi RH (badges), DSI (PC/comptes), Logistique (tenues/casier), Cadre & Qualité.
            </span>
          </button>
        </div>
      </section>

      {/* Featured Roles */}
      <section>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <h2 className="section-title" style={{ margin: 0 }}>
            Postes clés de la MAS
          </h2>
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

      {/* Structure Overview */}
      <section className="cards-grid">
        {STRUCTURE_DEVICES.map((pole) => (
          <div key={pole.pole} className="glass-panel" style={{ padding: 20 }}>
            <div className="row" style={{ gap: 10, marginBottom: 12 }}>
              <div className="icon-tile" style={{ background: pole.color, width: 36, height: 36, borderRadius: 11 }}>
                <Building2 size={18} />
              </div>
              <strong style={{ fontSize: 16.5 }}>{pole.pole}</strong>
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
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: 14, display: "block" }}>{item.name}</strong>
                    <span className="muted small">{item.detail}</span>
                  </div>
                  <span
                    className="badge"
                    style={{
                      background: `${pole.color}1e`,
                      color: pole.color,
                      flexShrink: 0,
                    }}
                  >
                    {item.places} pl.
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {/* Public Definitions */}
      <section className="cards-grid">
        {PUBLIC_DEFINITIONS.map((def) => (
          <div key={def.term} className="glass-panel" style={{ padding: 18 }}>
            <div className="row" style={{ gap: 8, marginBottom: 6 }}>
              <Shield size={16} style={{ color: def.color }} />
              <strong style={{ color: def.color, fontSize: 15 }}>{def.term}</strong>
            </div>
            <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              {def.definition}
            </p>
          </div>
        ))}
      </section>
    </div>
  );
}

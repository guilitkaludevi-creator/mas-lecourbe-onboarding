import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, ChevronRight, Lock, Plus, Users } from "lucide-react";
import { ProgressRing } from "../components/ProgressRing";
import { STAKEHOLDERS, STAKEHOLDER_MAP } from "../data/onboardingTemplates";
import type { OnboardingCase, OnboardingTask, StakeholderKey, TaskStatus } from "../types/models";

interface TrackerPageProps {
  cases: OnboardingCase[];
  tasksByCase: Record<string, OnboardingTask[]>;
  isLiveSync: boolean;
  canCreateCase: boolean;
  canUpdateTask: (task: OnboardingTask) => boolean;
  onOpenNewCase: () => void;
  onOpenCase: (caseId: string) => void;
  onQuickUpdateTaskStatus: (caseId: string, taskId: string, status: TaskStatus) => Promise<void>;
  onGoToAccount: () => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "À faire",
  in_progress: "En cours",
  blocked: "Bloqué",
  done: "Terminé",
};

export function TrackerPage({
  cases,
  tasksByCase,
  isLiveSync,
  canCreateCase,
  canUpdateTask,
  onOpenNewCase,
  onOpenCase,
  onQuickUpdateTaskStatus,
  onGoToAccount,
}: TrackerPageProps) {
  const [viewMode, setViewMode] = useState<"cases" | "stakeholders">("cases");
  const [selectedStakeholder, setSelectedStakeholder] = useState<StakeholderKey>("RH");

  const activeCases = cases.filter((c) => c.status !== "archived");
  const allTasks = useMemo(
    () =>
      activeCases.flatMap((c) =>
        (tasksByCase[c.id] || []).map((t) => ({ task: t, onboardingCase: c }))
      ),
    [activeCases, tasksByCase]
  );

  const todayISO = new Date().toISOString().slice(0, 10);
  const totalTasks = activeCases.reduce((s, c) => s + c.totalTasks, 0);
  const doneTasks = activeCases.reduce((s, c) => s + c.doneTasks, 0);
  const blockedTasks = activeCases.reduce((s, c) => s + c.blockedTasks, 0);
  const overdueTasks = allTasks.filter(
    ({ task }) => task.status !== "done" && task.dueDate < todayISO
  ).length;
  const globalPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

  const stakeholderTasks = allTasks
    .filter(({ task }) => task.stakeholder === selectedStakeholder)
    .sort((a, b) => {
      if (a.task.status === "done" && b.task.status !== "done") return 1;
      if (a.task.status !== "done" && b.task.status === "done") return -1;
      return a.task.dueDate.localeCompare(b.task.dueDate);
    });

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="row-between" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
        <div>
          <span className="eyebrow">Pilotage cadre & services</span>
          <h1 className="page-title">Suivi des arrivées</h1>
          <p className="page-subtitle">
            Orchestration multi-intervenants (RH, DSI, Cadre, Logistique, Admin, Qualité) de J-15 à
            J+60 pour chaque nouveau professionnel.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onOpenNewCase}
          disabled={isLiveSync && !canCreateCase}
        >
          <Plus size={18} />
          Nouvelle arrivée
        </button>
      </div>

      {!isLiveSync && (
        <div className="banner">
          <span>
            <strong>Mode aperçu démo :</strong> vous pouvez tester l'interface librement en local.
            Connectez-vous pour synchroniser vos vrais dossiers dans Firestore.
          </span>
          <button type="button" className="btn btn-glass btn-sm" onClick={onGoToAccount}>
            Se connecter
          </button>
        </div>
      )}

      {isLiveSync && !canCreateCase && (
        <div className="banner is-info">
          <span className="row" style={{ gap: 8 }}>
            <Lock size={16} />
            <span>
              Votre compte est en mode <strong>lecture / intervenant</strong>. Un administrateur
              peut activer les droits cadre ou intervenant depuis l'onglet Compte.
            </span>
          </span>
        </div>
      )}

      {/* KPI Cards — Bento Glass (Admin V45 inspired) */}
      <div className="kpi-grid reveal-stagger">
        <div className="glass-panel kpi-card kpi-accent-indigo">
          <div className="kpi-label">Arrivées actives</div>
          <div className="kpi-value">{activeCases.length}</div>
          <div className="muted small mt-1">Dossiers en cours</div>
        </div>
        <div className="glass-panel kpi-card kpi-accent-blue">
          <div className="kpi-label">Avancement global</div>
          <div className="kpi-value" style={{ color: "var(--accent-strong)" }}>
            {globalPct}%
          </div>
          <div className="muted small mt-1 tabular-nums">
            {doneTasks} / {totalTasks} tâches
          </div>
        </div>
        <div
          className={`glass-panel kpi-card ${overdueTasks > 0 ? "kpi-accent-amber" : "kpi-accent-green"}`}
        >
          <div className="kpi-label">En retard</div>
          <div className="kpi-value" style={{ color: overdueTasks > 0 ? "#d97706" : "#059669" }}>
            {overdueTasks}
          </div>
          <div className="muted small mt-1">Échéance dépassée</div>
        </div>
        <div
          className={`glass-panel kpi-card ${blockedTasks > 0 ? "kpi-accent-red" : "kpi-accent-green"}`}
        >
          <div className="kpi-label">Bloquées</div>
          <div className="kpi-value" style={{ color: blockedTasks > 0 ? "#dc2626" : "#059669" }}>
            {blockedTasks}
          </div>
          <div className="muted small mt-1">Action requise</div>
        </div>
      </div>

      {/* View Switcher */}
      <div className="segmented" style={{ maxWidth: 420 }}>
        <button
          type="button"
          className={viewMode === "cases" ? "is-active" : ""}
          onClick={() => setViewMode("cases")}
        >
          Par arrivant ({activeCases.length})
        </button>
        <button
          type="button"
          className={viewMode === "stakeholders" ? "is-active" : ""}
          onClick={() => setViewMode("stakeholders")}
        >
          Par intervenant (6)
        </button>
      </div>

      {viewMode === "cases" && (
        <div className="cards-grid reveal-stagger">
          {activeCases.length === 0 ? (
            <div className="glass-panel" style={{ padding: 28, textAlign: "center", gridColumn: "1 / -1" }}>
              <Users size={28} style={{ color: "var(--text-tertiary)", marginBottom: 8 }} />
              <strong style={{ display: "block" }}>Aucune arrivée enregistrée</strong>
              <p className="muted mt-1">
                Créez un premier dossier pour générer automatiquement les tâches RH, DSI, Logistique
                et Cadre.
              </p>
            </div>
          ) : (
            activeCases.map((c) => {
              const pct = c.totalTasks ? Math.round((c.doneTasks / c.totalTasks) * 100) : 0;
              return (
                <button
                  key={c.id}
                  type="button"
                  className="glass-panel case-card pressable"
                  onClick={() => onOpenCase(c.id)}
                >
                  <div className="row" style={{ gap: 14, width: "100%" }}>
                    <ProgressRing
                      value={pct}
                      size={66}
                      strokeWidth={6}
                      color={c.blockedTasks > 0 ? "#d97706" : pct === 100 ? "#10b981" : "#0a84ff"}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row-wrap">
                        <strong style={{ fontSize: 16.5 }}>{c.fullName}</strong>
                        <span className="badge badge-soft">{c.contractType}</span>
                      </div>
                      <span className="muted small" style={{ display: "block", marginTop: 2 }}>
                        {c.jobRoleTitle}
                      </span>
                      <span className="muted small" style={{ display: "block" }}>
                        {c.unit} · J0 :{" "}
                        <strong>
                          {new Date(`${c.startDate}T12:00:00`).toLocaleDateString("fr-FR")}
                        </strong>
                      </span>
                    </div>
                    <ChevronRight size={18} style={{ color: "var(--text-tertiary)", flexShrink: 0 }} />
                  </div>

                  <div className="row-between" style={{ width: "100%", paddingTop: 4 }}>
                    <div className="row-wrap">
                      <span className="badge badge-soft">
                        <CheckCircle2 size={12} style={{ color: "#10b981" }} /> {c.doneTasks}/{c.totalTasks}
                      </span>
                      {c.blockedTasks > 0 && (
                        <span
                          className="badge"
                          style={{ background: "rgba(220,38,38,0.14)", color: "#dc2626" }}
                        >
                          <AlertCircle size={12} /> {c.blockedTasks} bloquée{c.blockedTasks > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                    <span className="small" style={{ color: "var(--accent)", fontWeight: 600 }}>
                      Voir les tâches
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}

      {viewMode === "stakeholders" && (
        <div className="stack">
          <div className="chip-row scroll-x">
            {STAKEHOLDERS.map((s) => {
              const count = allTasks.filter(
                ({ task }) => task.stakeholder === s.key && task.status !== "done"
              ).length;
              return (
                <button
                  key={s.key}
                  type="button"
                  className={`chip ${selectedStakeholder === s.key ? "is-active" : ""}`}
                  onClick={() => setSelectedStakeholder(s.key)}
                >
                  {s.shortLabel} ({count} à traiter)
                </button>
              );
            })}
          </div>

          <div className="glass-panel" style={{ padding: 18 }}>
            <div className="row-between" style={{ flexWrap: "wrap", marginBottom: 12 }}>
              <div>
                <strong style={{ fontSize: 17, color: STAKEHOLDER_MAP[selectedStakeholder].color }}>
                  {STAKEHOLDER_MAP[selectedStakeholder].label}
                </strong>
                <p className="muted small" style={{ margin: "2px 0 0" }}>
                  {STAKEHOLDER_MAP[selectedStakeholder].description}
                </p>
              </div>
              <span className="badge badge-soft">{stakeholderTasks.length} tâches au total</span>
            </div>

            {stakeholderTasks.length === 0 ? (
              <div className="muted" style={{ textAlign: "center", padding: "20px 0" }}>
                Aucune tâche assignée à cet intervenant.
              </div>
            ) : (
              <div className="stack-sm">
                {stakeholderTasks.map(({ task, onboardingCase }) => {
                  const editable = canUpdateTask(task);
                  const isOverdue = task.status !== "done" && task.dueDate < todayISO;
                  return (
                    <div key={task.id} className="task-row">
                      <div className="row-between" style={{ alignItems: "flex-start" }}>
                        <div>
                          <div className="row-wrap" style={{ marginBottom: 4 }}>
                            <button
                              type="button"
                              className="badge badge-soft"
                              onClick={() => onOpenCase(onboardingCase.id)}
                            >
                              {onboardingCase.fullName}
                            </button>
                            <span className="badge badge-soft">{task.milestone}</span>
                            <span
                              className="muted small"
                              style={{
                                color: isOverdue ? "#dc2626" : undefined,
                                fontWeight: isOverdue ? 700 : 500,
                              }}
                            >
                              {new Date(`${task.dueDate}T12:00:00`).toLocaleDateString("fr-FR")}
                              {isOverdue ? " · En retard" : ""}
                            </span>
                          </div>
                          <strong style={{ fontSize: 14.5, display: "block" }}>{task.title}</strong>
                          <span className="muted small">{task.description}</span>
                        </div>
                      </div>
                      <div className="task-status-group">
                        {(["todo", "in_progress", "blocked", "done"] as TaskStatus[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={!editable}
                            className={`task-status-btn status-${st} ${task.status === st ? "is-active" : ""}`}
                            onClick={() => void onQuickUpdateTaskStatus(onboardingCase.id, task.id, st)}
                          >
                            {STATUS_LABELS[st]}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, ChevronRight, Eye, Lock, Plus, Users } from "lucide-react";
import { DualProgressRings } from "../components/DualProgressRings";
import { InfoTip } from "../components/InfoTip";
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
  onOpenNewcomerView: (caseId: string) => void;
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
  onOpenNewcomerView,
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
          <span className="eyebrow">Pilotage cadre &amp; services</span>
          <div className="title-row">
            <h1 className="page-title">Suivi des arrivées</h1>
            <InfoTip
              title="Fonctionnement du suivi"
              description="Chaque arrivée génère automatiquement les tâches de J-15 à J+60 réparties entre 6 intervenants."
              bullets={STAKEHOLDERS.map((s) => `${s.shortLabel} : ${s.description}`)}
            />
          </div>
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
            <strong>Mode aperçu démo</strong> — connectez-vous pour synchroniser Firestore.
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
            <span>Droits cadre requis pour créer un dossier.</span>
          </span>
        </div>
      )}

      <div className="kpi-grid">
        <div className="glass-panel kpi-card" style={{ background: "var(--kpi-blue-bg)", borderColor: "var(--kpi-blue-border)" }}>
          <div className="kpi-label">Arrivées</div>
          <div className="kpi-value">{activeCases.length}</div>
        </div>
        <div className="glass-panel kpi-card" style={{ background: "var(--kpi-indigo-bg)", borderColor: "var(--kpi-indigo-border)" }}>
          <div className="kpi-label">Avancement</div>
          <div className="kpi-value" style={{ color: "var(--accent-strong)" }}>{globalPct}%</div>
          <div className="muted small mt-1">{doneTasks}/{totalTasks}</div>
        </div>
        <div className="glass-panel kpi-card" style={{ background: overdueTasks > 0 ? "var(--kpi-amber-bg)" : "var(--kpi-green-bg)", borderColor: overdueTasks > 0 ? "var(--kpi-amber-border)" : "var(--kpi-green-border)" }}>
          <div className="kpi-label">En retard</div>
          <div className="kpi-value" style={{ color: overdueTasks > 0 ? "#d97706" : "#059669" }}>
            {overdueTasks}
          </div>
        </div>
        <div className="glass-panel kpi-card" style={{ background: blockedTasks > 0 ? "var(--kpi-red-bg)" : "var(--kpi-green-bg)", borderColor: blockedTasks > 0 ? "var(--kpi-red-border)" : "var(--kpi-green-border)" }}>
          <div className="kpi-label">Bloquées</div>
          <div className="kpi-value" style={{ color: blockedTasks > 0 ? "#dc2626" : "#059669" }}>
            {blockedTasks}
          </div>
        </div>
      </div>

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
        <div className="cards-grid">
          {activeCases.length === 0 ? (
            <div className="glass-panel" style={{ padding: 28, textAlign: "center", gridColumn: "1 / -1" }}>
              <Users size={28} style={{ color: "var(--text-tertiary)", marginBottom: 8 }} />
              <strong style={{ display: "block" }}>Aucune arrivée enregistrée</strong>
            </div>
          ) : (
            activeCases.map((c) => {
              const teamPct = c.totalTasks ? Math.round((c.doneTasks / c.totalTasks) * 100) : 0;
              const nTotal = c.newcomerTotalTasks ?? 0;
              const nDone = c.newcomerDoneTasks ?? 0;
              const nPct = nTotal ? Math.round((nDone / nTotal) * 100) : 0;
              return (
                <div
                  key={c.id}
                  className="glass-panel case-card pressable"
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenCase(c.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onOpenCase(c.id);
                    }
                  }}
                >
                  <div className="row" style={{ gap: 14, width: "100%" }}>
                    <DualProgressRings outerPct={nPct} innerPct={teamPct} size={74} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="row-wrap">
                        <strong style={{ fontSize: 16 }}>{c.fullName}</strong>
                        <span className="badge badge-soft">{c.contractType}</span>
                      </div>
                      <span className="muted small" style={{ display: "block", marginTop: 2 }}>
                        {c.unit} · J0 : {new Date(`${c.startDate}T12:00:00`).toLocaleDateString("fr-FR")}
                      </span>
                      <div className="stack-sm mt-2" style={{ gap: 5 }}>
                        <div className="row-between" style={{ fontSize: 11.5 }}>
                          <span className="muted">Équipes ({c.doneTasks}/{c.totalTasks})</span>
                          <strong style={{ color: "#6366f1" }}>{teamPct}%</strong>
                        </div>
                        <div className="progress-track" style={{ height: 5 }}>
                          <div className="progress-fill" style={{ width: `${teamPct}%`, background: "linear-gradient(90deg,#6366f1,#38bdf8)" }} />
                        </div>
                        <div className="row-between" style={{ fontSize: 11.5 }}>
                          <span className="muted">Accueilli ({nDone}/{nTotal})</span>
                          <strong style={{ color: "#10b981" }}>{nPct}%</strong>
                        </div>
                        <div className="progress-track" style={{ height: 5 }}>
                          <div className="progress-fill" style={{ width: `${nPct}%`, background: "linear-gradient(90deg,#0a84ff,#10b981)" }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="row-between" style={{ width: "100%", paddingTop: 4 }}>
                    <div className="row-wrap">
                      {c.blockedTasks > 0 ? (
                        <span className="badge" style={{ background: "rgba(220,38,38,0.14)", color: "#dc2626" }}>
                          <AlertCircle size={12} /> {c.blockedTasks} bloquée{c.blockedTasks > 1 ? "s" : ""}
                        </span>
                      ) : (
                        <span className="badge badge-soft">
                          <CheckCircle2 size={12} style={{ color: "#10b981" }} /> Fluide
                        </span>
                      )}
                    </div>
                    <div className="row" style={{ gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        style={{ padding: "5px 10px", fontSize: 12 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenNewcomerView(c.id);
                        }}
                      >
                        <Eye size={13} /> Vue accueilli
                      </button>
                      <ChevronRight size={17} style={{ color: "var(--text-tertiary)" }} />
                    </div>
                  </div>
                </div>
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
                  {s.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          <div className="glass-panel" style={{ padding: 18 }}>
            <div className="compact-card-head" style={{ marginBottom: 12 }}>
              <strong style={{ fontSize: 16.5, color: STAKEHOLDER_MAP[selectedStakeholder].color }}>
                {STAKEHOLDER_MAP[selectedStakeholder].label}
              </strong>
              <InfoTip
                title={STAKEHOLDER_MAP[selectedStakeholder].label}
                description={STAKEHOLDER_MAP[selectedStakeholder].description}
                bullets={STAKEHOLDER_MAP[selectedStakeholder].examples}
              />
            </div>

            {stakeholderTasks.length === 0 ? (
              <div className="muted" style={{ textAlign: "center", padding: "20px 0" }}>
                Aucune tâche assignée.
              </div>
            ) : (
              <div className="stack-sm">
                {stakeholderTasks.map(({ task, onboardingCase }) => {
                  const editable = canUpdateTask(task);
                  const isOverdue = task.status !== "done" && task.dueDate < todayISO;
                  return (
                    <div key={task.id} className="task-row">
                      <div className="compact-card-head" style={{ alignItems: "flex-start" }}>
                        <div style={{ minWidth: 0 }}>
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
                              style={{ color: isOverdue ? "#dc2626" : undefined, fontWeight: isOverdue ? 700 : 500 }}
                            >
                              {new Date(`${task.dueDate}T12:00:00`).toLocaleDateString("fr-FR")}
                              {isOverdue ? " · Retard" : ""}
                            </span>
                          </div>
                          <strong style={{ fontSize: 14.5, display: "block" }}>{task.title}</strong>
                        </div>
                        <InfoTip
                          title={task.title}
                          description={task.description}
                          bullets={task.note ? [`Note : ${task.note}`] : undefined}
                        />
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

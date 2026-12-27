import { useState, type FormEvent } from "react";
import { AlertCircle, Plus, Trash2 } from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { ProgressRing } from "./ProgressRing";
import { InfoTip } from "./InfoTip";
import { STAKEHOLDERS, STAKEHOLDER_MAP, addDaysISO, MILESTONE_OFFSETS } from "../data/onboardingTemplates";
import type {
  MilestoneKey,
  OnboardingCase,
  OnboardingTask,
  StakeholderKey,
  TaskStatus,
} from "../types/models";

interface CaseDetailSheetProps {
  onboardingCase: OnboardingCase | null;
  tasks: OnboardingTask[];
  canManage: boolean;
  canUpdateTask: (task: OnboardingTask) => boolean;
  onUpdateTask: (
    caseId: string,
    taskId: string,
    patch: { status?: TaskStatus; note?: string }
  ) => Promise<void>;
  onAddTask: (
    caseId: string,
    input: {
      title: string;
      description: string;
      stakeholder: StakeholderKey;
      milestone: MilestoneKey;
      dueDate: string;
      priority: "normale" | "haute";
      sortOrder: number;
    }
  ) => Promise<void>;
  onDeleteTask: (caseId: string, taskId: string) => Promise<void>;
  onDeleteCase: (caseId: string) => Promise<void>;
  onClose: () => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "À faire",
  in_progress: "En cours",
  blocked: "Bloqué",
  done: "Terminé",
};

const MILESTONES: MilestoneKey[] = ["J-15", "J-7", "J-1", "J0", "J+7", "J+30", "J+60"];

export function CaseDetailSheet({
  onboardingCase,
  tasks,
  canManage,
  canUpdateTask,
  onUpdateTask,
  onAddTask,
  onDeleteTask,
  onDeleteCase,
  onClose,
}: CaseDetailSheetProps) {
  const [stakeholderFilter, setStakeholderFilter] = useState<StakeholderKey | "ALL">("ALL");
  const [milestoneFilter, setMilestoneFilter] = useState<MilestoneKey | "ALL">("ALL");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newStakeholder, setNewStakeholder] = useState<StakeholderKey>("RH");
  const [newMilestone, setNewMilestone] = useState<MilestoneKey>("J0");
  const [newPriority, setNewPriority] = useState<"normale" | "haute">("normale");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  if (!onboardingCase) return null;

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const blockedCount = tasks.filter((t) => t.status === "blocked").length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  const filtered = tasks.filter((t) => {
    if (stakeholderFilter !== "ALL" && t.stakeholder !== stakeholderFilter) return false;
    if (milestoneFilter !== "ALL" && t.milestone !== milestoneFilter) return false;
    return true;
  });

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onAddTask(onboardingCase.id, {
      title: newTitle.trim(),
      description: "Tâche ajoutée manuellement par l'encadrement.",
      stakeholder: newStakeholder,
      milestone: newMilestone,
      dueDate: addDaysISO(onboardingCase.startDate, MILESTONE_OFFSETS[newMilestone]),
      priority: newPriority,
      sortOrder: tasks.length + 1,
    });
    setNewTitle("");
    setShowAddForm(false);
  };

  const todayISO = new Date().toISOString().slice(0, 10);

  return (
    <GlassSheet
      open={Boolean(onboardingCase)}
      onClose={onClose}
      title={onboardingCase.fullName}
      eyebrow={`${onboardingCase.contractType} · ${onboardingCase.unit}`}
      wide
      headerExtra={
        <div className="muted small mt-1">
          {onboardingCase.jobRoleTitle} · Arrivée le{" "}
          <strong>{new Date(`${onboardingCase.startDate}T12:00:00`).toLocaleDateString("fr-FR")}</strong>
        </div>
      }
    >
      <div className="stack">
        {/* Progress Overview */}
        <div className="glass-panel" style={{ padding: 16 }}>
          <div className="row" style={{ gap: 16, flexWrap: "wrap" }}>
            <ProgressRing
              value={pct}
              size={76}
              strokeWidth={7}
              color={blockedCount > 0 ? "#d97706" : pct === 100 ? "#10b981" : "#0a84ff"}
            />
            <div style={{ flex: 1, minWidth: 200 }}>
              <div className="row-wrap">
                <span className="badge badge-soft">
                  {doneCount} / {tasks.length} terminées
                </span>
                {blockedCount > 0 && (
                  <span
                    className="badge"
                    style={{
                      background: "rgba(220,38,38,0.14)",
                      color: "#dc2626",
                      border: "1px solid rgba(220,38,38,0.3)",
                    }}
                  >
                    <AlertCircle size={12} /> {blockedCount} bloquée{blockedCount > 1 ? "s" : ""}
                  </span>
                )}
              </div>
              <div className="muted small mt-2">
                {onboardingCase.tutorName && <>Tuteur : <strong>{onboardingCase.tutorName}</strong> · </>}
                {onboardingCase.managerName && <>Cadre : <strong>{onboardingCase.managerName}</strong></>}
              </div>
              {onboardingCase.notes && (
                <p style={{ margin: "6px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
                  {onboardingCase.notes}
                </p>
              )}
            </div>
            {canManage && (
              <div className="row-wrap">
                <button
                  type="button"
                  className="btn btn-glass btn-sm"
                  onClick={() => setShowAddForm((v) => !v)}
                >
                  <Plus size={15} />
                  Tâche
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    if (window.confirm(`Supprimer le suivi de ${onboardingCase.fullName} ?`)) {
                      void onDeleteCase(onboardingCase.id).then(onClose);
                    }
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Add Custom Task Form */}
        {showAddForm && canManage && (
          <form className="glass-panel stack-sm" style={{ padding: 14 }} onSubmit={handleAdd}>
            <strong style={{ fontSize: 14 }}>Ajouter une tâche personnalisée</strong>
            <input
              className="input"
              placeholder="Intitulé de la tâche…"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
            <div className="form-grid cols-2">
              <select
                className="select"
                value={newStakeholder}
                onChange={(e) => setNewStakeholder(e.target.value as StakeholderKey)}
              >
                {STAKEHOLDERS.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
              <select
                className="select"
                value={newMilestone}
                onChange={(e) => setNewMilestone(e.target.value as MilestoneKey)}
              >
                {MILESTONES.map((m) => (
                  <option key={m} value={m}>
                    Échéance {m}
                  </option>
                ))}
              </select>
            </div>
            <div className="row-between">
              <label className="row small" style={{ cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={newPriority === "haute"}
                  onChange={(e) => setNewPriority(e.target.checked ? "haute" : "normale")}
                />
                Priorité haute
              </label>
              <div className="row">
                <button type="button" className="btn btn-glass btn-sm" onClick={() => setShowAddForm(false)}>
                  Annuler
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Ajouter
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Filters */}
        <div className="chip-row scroll-x">
          <button
            type="button"
            className={`chip ${stakeholderFilter === "ALL" ? "is-active" : ""}`}
            onClick={() => setStakeholderFilter("ALL")}
          >
            Tous ({tasks.length})
          </button>
          {STAKEHOLDERS.map((s) => {
            const count = tasks.filter((t) => t.stakeholder === s.key).length;
            if (!count) return null;
            return (
              <button
                key={s.key}
                type="button"
                className={`chip ${stakeholderFilter === s.key ? "is-active" : ""}`}
                onClick={() => setStakeholderFilter(s.key)}
              >
                {s.shortLabel} ({count})
              </button>
            );
          })}
        </div>

        <div className="chip-row scroll-x" style={{ paddingTop: 0 }}>
          <button
            type="button"
            className={`chip ${milestoneFilter === "ALL" ? "is-active" : ""}`}
            onClick={() => setMilestoneFilter("ALL")}
          >
            Tous jalons
          </button>
          {MILESTONES.map((m) => (
            <button
              key={m}
              type="button"
              className={`chip ${milestoneFilter === m ? "is-active" : ""}`}
              onClick={() => setMilestoneFilter(m)}
            >
              {m}
            </button>
          ))}
        </div>

        {/* Tasks List */}
        <div className="stack-sm">
          {filtered.length === 0 && (
            <div className="muted" style={{ textAlign: "center", padding: "20px 0" }}>
              Aucune tâche pour ce filtre.
            </div>
          )}
          {filtered.map((task) => {
            const meta = STAKEHOLDER_MAP[task.stakeholder];
            const editable = canUpdateTask(task);
            const isOverdue = task.status !== "done" && task.dueDate < todayISO;
            const isEditing = editingNoteId === task.id;

            return (
              <div key={task.id} className="task-row">
                <div className="row-between" style={{ alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row-wrap" style={{ marginBottom: 4 }}>
                      <span
                        className="badge"
                        style={{
                          background: `${meta.color}1e`,
                          color: meta.color,
                          border: `1px solid ${meta.color}36`,
                        }}
                      >
                        {meta.shortLabel}
                      </span>
                      <span className="badge badge-soft">{task.milestone}</span>
                      <span
                        className="muted small"
                        style={{ color: isOverdue ? "#dc2626" : undefined, fontWeight: isOverdue ? 700 : 500 }}
                      >
                        {new Date(`${task.dueDate}T12:00:00`).toLocaleDateString("fr-FR")}
                        {isOverdue ? " · En retard" : ""}
                      </span>
                      {task.priority === "haute" && (
                        <span
                          className="badge"
                          style={{ background: "rgba(217,119,6,0.16)", color: "#b45309" }}
                        >
                          Priorité haute
                        </span>
                      )}
                    </div>
                    <strong style={{ fontSize: 15, display: "block" }}>{task.title}</strong>
                  </div>
                  <div className="row" style={{ gap: 6, flexShrink: 0 }}>
                    <InfoTip title={task.title} description={task.description} />
                    {canManage && (
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Supprimer cette tâche"
                        style={{ width: 28, height: 28 }}
                        onClick={() => {
                          if (window.confirm(`Supprimer « ${task.title} » ?`)) {
                            void onDeleteTask(onboardingCase.id, task.id);
                          }
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {/* 1-tap Status Switcher */}
                <div className="task-status-group">
                  {(["todo", "in_progress", "blocked", "done"] as TaskStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={!editable}
                      className={`task-status-btn status-${st} ${task.status === st ? "is-active" : ""}`}
                      onClick={() => void onUpdateTask(onboardingCase.id, task.id, { status: st })}
                    >
                      {STATUS_LABELS[st]}
                    </button>
                  ))}
                </div>

                {/* Note Display / Editor */}
                {isEditing ? (
                  <div className="stack-sm">
                    <textarea
                      className="textarea"
                      style={{ minHeight: 60 }}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Ajouter une précision de suivi (ex : PC commandé, badge remis…)"
                    />
                    <div className="row" style={{ justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        onClick={() => setEditingNoteId(null)}
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          void onUpdateTask(onboardingCase.id, task.id, { note: noteDraft });
                          setEditingNoteId(null);
                        }}
                      >
                        Enregistrer
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="row-between">
                    <span className="muted small" style={{ fontStyle: task.note ? "normal" : "italic" }}>
                      {task.note || "Aucune note de suivi"}
                    </span>
                    {editable && (
                      <button
                        type="button"
                        className="small"
                        style={{ color: "var(--accent)", fontWeight: 600 }}
                        onClick={() => {
                          setEditingNoteId(task.id);
                          setNoteDraft(task.note || "");
                        }}
                      >
                        {task.note ? "Modifier la note" : "Ajouter une note"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </GlassSheet>
  );
}

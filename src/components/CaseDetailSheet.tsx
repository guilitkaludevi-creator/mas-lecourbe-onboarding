import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CalendarPlus, Check, Plus, Trash2 } from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { DualProgressRings } from "./DualProgressRings";
import { CelebrationBurst, triggerHaptic } from "./CelebrationBurst";
import { InfoTip } from "./InfoTip";
import {
  MILESTONE_OFFSETS,
  NEWCOMER_CATEGORY_META,
  STAKEHOLDERS,
  STAKEHOLDER_MAP,
  addDaysISO,
  buildDefaultWelcomeInfo,
} from "../data/onboardingTemplates";
import type {
  AppointmentStatus,
  MilestoneKey,
  NewcomerTask,
  NewcomerTaskCategory,
  OnboardingAppointment,
  OnboardingCase,
  OnboardingTask,
  StakeholderKey,
  TaskStatus,
  WelcomeInfo,
} from "../types/models";

interface CaseDetailSheetProps {
  onboardingCase: OnboardingCase | null;
  tasks: OnboardingTask[];
  newcomerTasks: NewcomerTask[];
  appointments: OnboardingAppointment[];
  canManage: boolean;
  canUpdateTask: (task: OnboardingTask) => boolean;
  onUpdateCase: (
    caseId: string,
    patch: Partial<Pick<OnboardingCase, "candidateEmail" | "welcomeInfo" | "tutorName" | "managerName">>
  ) => Promise<void>;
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
  onAddNewcomerTask: (
    caseId: string,
    input: {
      title: string;
      description: string;
      category: NewcomerTaskCategory;
      contactPerson: string;
      location: string;
      milestone: MilestoneKey;
      dueDate: string;
      assignedByName: string;
      sortOrder: number;
    }
  ) => Promise<void>;
  onToggleNewcomerTask: (
    caseId: string,
    taskId: string,
    patch: { completed?: boolean; newcomerNote?: string }
  ) => Promise<void>;
  onDeleteNewcomerTask: (caseId: string, taskId: string) => Promise<void>;
  onAddAppointment: (
    caseId: string,
    input: {
      title: string;
      date: string;
      time: string;
      duration: string;
      location: string;
      withPerson: string;
      topic: string;
      linkedTaskTitle: string;
    }
  ) => Promise<void>;
  onUpdateAppointmentStatus: (
    caseId: string,
    apptId: string,
    status: AppointmentStatus
  ) => Promise<void>;
  onDeleteAppointment: (caseId: string, apptId: string) => Promise<void>;
  onDeleteCase: (caseId: string) => Promise<void>;
  onOpenNewcomerPreview: (caseId: string) => void;
  onClose: () => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "À faire",
  in_progress: "En cours",
  blocked: "Bloqué",
  done: "Terminé",
};

const APPT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: "Planifié",
  confirmed: "Confirmé ✓",
  done: "Terminé",
  cancelled: "Annulé",
};

const MILESTONES: MilestoneKey[] = ["J-15", "J-7", "J-1", "J0", "J+7", "J+30", "J+60"];

export function CaseDetailSheet({
  onboardingCase,
  tasks,
  newcomerTasks,
  appointments,
  canManage,
  canUpdateTask,
  onUpdateCase,
  onUpdateTask,
  onAddTask,
  onDeleteTask,
  onAddNewcomerTask,
  onToggleNewcomerTask,
  onDeleteNewcomerTask,
  onAddAppointment,
  onUpdateAppointmentStatus,
  onDeleteAppointment,
  onDeleteCase,
  onOpenNewcomerPreview,
  onClose,
}: CaseDetailSheetProps) {
  const [innerTab, setInnerTab] = useState<"equipes" | "accueilli" | "rdv" | "repas">("equipes");
  const [stakeholderFilter, setStakeholderFilter] = useState<StakeholderKey | "ALL">("ALL");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newStakeholder, setNewStakeholder] = useState<StakeholderKey>("RH");
  const [newMilestone, setNewMilestone] = useState<MilestoneKey>("J0");
  const [newPriority, setNewPriority] = useState<"normale" | "haute">("normale");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [burstMap, setBurstMap] = useState<Record<string, number>>({});

  // Newcomer mission form
  const [showMissionForm, setShowMissionForm] = useState(false);
  const [mTitle, setMTitle] = useState("");
  const [mDesc, setMDesc] = useState("");
  const [mCat, setMCat] = useState<NewcomerTaskCategory>("document");
  const [mContact, setMContact] = useState("");
  const [mLocation, setMLocation] = useState("");
  const [mMilestone, setMMilestone] = useState<MilestoneKey>("J+7");

  // Appointment form
  const [showApptForm, setShowApptForm] = useState(false);
  const [aTitle, setATitle] = useState("");
  const [aDate, setADate] = useState("");
  const [aTime, setATime] = useState("14:30");
  const [aDuration, setADuration] = useState("30 min");
  const [aLocation, setALocation] = useState("Bureau 255 (U2)");
  const [aWith, setAWith] = useState("");
  const [aTopic, setATopic] = useState("");
  const [aLinkedTask, setALinkedTask] = useState("");

  // Welcome / Meal edit state
  const [emailDraft, setEmailDraft] = useState("");
  const [welcomeDraft, setWelcomeDraft] = useState<WelcomeInfo | null>(null);

  useEffect(() => {
    if (!onboardingCase) return;
    setInnerTab("equipes");
    setEmailDraft(onboardingCase.candidateEmail || "");
    setWelcomeDraft(
      onboardingCase.welcomeInfo ||
        buildDefaultWelcomeInfo(
          onboardingCase.managerName,
          onboardingCase.tutorName,
          onboardingCase.unit
        )
    );
    setADate(addDaysISO(onboardingCase.startDate, 7));
    setAWith(onboardingCase.managerName || "Cadre d'accueil");
  }, [onboardingCase?.id]);

  if (!onboardingCase) return null;

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const blockedCount = tasks.filter((t) => t.status === "blocked").length;
  const teamPct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  const nDone = newcomerTasks.filter((t) => t.completed).length;
  const nPct = newcomerTasks.length ? Math.round((nDone / newcomerTasks.length) * 100) : 0;

  const filteredTasks = tasks.filter(
    (t) => stakeholderFilter === "ALL" || t.stakeholder === stakeholderFilter
  );

  const todayISO = new Date().toISOString().slice(0, 10);

  const handleAddTeamTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onAddTask(onboardingCase.id, {
      title: newTitle.trim(),
      description: "Tâche ajoutée par l'encadrement.",
      stakeholder: newStakeholder,
      milestone: newMilestone,
      dueDate: addDaysISO(onboardingCase.startDate, MILESTONE_OFFSETS[newMilestone]),
      priority: newPriority,
      sortOrder: tasks.length + 1,
    });
    setNewTitle("");
    setShowAddForm(false);
  };

  const handleAddMission = async (e: FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    await onAddNewcomerTask(onboardingCase.id, {
      title: mTitle.trim(),
      description: mDesc.trim() || "Mission transmise par votre cadre.",
      category: mCat,
      contactPerson: mContact.trim(),
      location: mLocation.trim(),
      milestone: mMilestone,
      dueDate: addDaysISO(onboardingCase.startDate, MILESTONE_OFFSETS[mMilestone]),
      assignedByName: onboardingCase.managerName || "Direction MAS",
      sortOrder: newcomerTasks.length + 1,
    });
    setMTitle("");
    setMDesc("");
    setMContact("");
    setMLocation("");
    setShowMissionForm(false);
  };

  const handleAddAppt = async (e: FormEvent) => {
    e.preventDefault();
    if (!aTitle.trim() || !aDate) return;
    await onAddAppointment(onboardingCase.id, {
      title: aTitle.trim(),
      date: aDate,
      time: aTime,
      duration: aDuration,
      location: aLocation.trim(),
      withPerson: aWith.trim(),
      topic: aTopic.trim(),
      linkedTaskTitle: aLinkedTask.trim(),
    });
    setATitle("");
    setATopic("");
    setALinkedTask("");
    setShowApptForm(false);
  };

  const openApptFromMission = (missionTitle: string) => {
    setInnerTab("rdv");
    setShowApptForm(true);
    setATitle(`Retour : ${missionTitle.slice(0, 48)}`);
    setALinkedTask(missionTitle);
  };

  return (
    <GlassSheet
      open={Boolean(onboardingCase)}
      onClose={onClose}
      title={onboardingCase.fullName}
      eyebrow={`${onboardingCase.contractType} · ${onboardingCase.unit}`}
      wide
      headerExtra={
        <div className="muted small mt-1">
          {onboardingCase.jobRoleTitle} · J0 :{" "}
          <strong>{new Date(`${onboardingCase.startDate}T12:00:00`).toLocaleDateString("fr-FR")}</strong>
        </div>
      }
    >
      <div className="stack">
        {/* Dual Progress Overview */}
        <div className="glass-panel" style={{ padding: 16 }}>
          <div className="row" style={{ gap: 16, flexWrap: "wrap" }}>
            <DualProgressRings outerPct={nPct} innerPct={teamPct} size={86} />
            <div style={{ flex: "1 1 200px", minWidth: 0 }}>
              <div className="ring-legend">
                <div className="row" style={{ gap: 7 }}>
                  <span className="ring-legend-dot" style={{ background: "linear-gradient(135deg,#0a84ff,#10b981)" }} />
                  <span>
                    <strong>Accueilli :</strong> {nDone}/{newcomerTasks.length} ({nPct}%)
                  </span>
                </div>
                <div className="row" style={{ gap: 7 }}>
                  <span className="ring-legend-dot" style={{ background: "linear-gradient(135deg,#6366f1,#38bdf8)" }} />
                  <span>
                    <strong>Équipes :</strong> {doneCount}/{tasks.length} ({teamPct}%)
                  </span>
                </div>
              </div>
              {blockedCount > 0 && (
                <span
                  className="badge mt-2"
                  style={{ background: "rgba(220,38,38,0.14)", color: "#dc2626" }}
                >
                  <AlertCircle size={12} /> {blockedCount} bloquée{blockedCount > 1 ? "s" : ""}
                </span>
              )}
            </div>
            <div className="row-wrap">
              <button
                type="button"
                className="btn btn-glass btn-sm"
                onClick={() => {
                  onOpenNewcomerPreview(onboardingCase.id);
                  onClose();
                }}
              >
                Vue accueilli
              </button>
              {canManage && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  aria-label="Supprimer le dossier"
                  onClick={() => {
                    if (window.confirm(`Supprimer le suivi de ${onboardingCase.fullName} ?`)) {
                      void onDeleteCase(onboardingCase.id).then(onClose);
                    }
                  }}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 4-tab Segmented Control */}
        <div className="segmented" role="tablist" aria-label="Gestion du dossier">
          <button type="button" className={innerTab === "equipes" ? "is-active" : ""} onClick={() => setInnerTab("equipes")}>
            Équipes
          </button>
          <button type="button" className={innerTab === "accueilli" ? "is-active" : ""} onClick={() => setInnerTab("accueilli")}>
            Accueilli
          </button>
          <button type="button" className={innerTab === "rdv" ? "is-active" : ""} onClick={() => setInnerTab("rdv")}>
            RDV ({appointments.length})
          </button>
          <button type="button" className={innerTab === "repas" ? "is-active" : ""} onClick={() => setInnerTab("repas")}>
            Accueil
          </button>
        </div>

        {/* TAB 1: Équipes */}
        {innerTab === "equipes" && (
          <div className="stack">
            <div className="row-between">
              <div className="chip-row scroll-x" style={{ flex: 1, paddingBottom: 2 }}>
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
              {canManage && (
                <button
                  type="button"
                  className="btn btn-glass btn-sm"
                  style={{ flexShrink: 0 }}
                  onClick={() => setShowAddForm((v) => !v)}
                >
                  <Plus size={14} /> Tâche
                </button>
              )}
            </div>

            {showAddForm && canManage && (
              <form className="glass-panel stack-sm" style={{ padding: 14 }} onSubmit={handleAddTeamTask}>
                <input
                  className="input"
                  placeholder="Intitulé de la tâche équipe…"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  required
                />
                <div className="form-grid cols-2">
                  <select className="select" value={newStakeholder} onChange={(e) => setNewStakeholder(e.target.value as StakeholderKey)}>
                    {STAKEHOLDERS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                  </select>
                  <select className="select" value={newMilestone} onChange={(e) => setNewMilestone(e.target.value as MilestoneKey)}>
                    {MILESTONES.map((m) => <option key={m} value={m}>Échéance {m}</option>)}
                  </select>
                </div>
                <div className="row-between">
                  <label className="row small" style={{ cursor: "pointer" }}>
                    <input type="checkbox" checked={newPriority === "haute"} onChange={(e) => setNewPriority(e.target.checked ? "haute" : "normale")} />
                    Priorité haute
                  </label>
                  <div className="row">
                    <button type="button" className="btn btn-glass btn-sm" onClick={() => setShowAddForm(false)}>Annuler</button>
                    <button type="submit" className="btn btn-primary btn-sm">Ajouter</button>
                  </div>
                </div>
              </form>
            )}

            <div className="stack-sm">
              {filteredTasks.map((task) => {
                const meta = STAKEHOLDER_MAP[task.stakeholder];
                const editable = canUpdateTask(task);
                const isOverdue = task.status !== "done" && task.dueDate < todayISO;
                const isEditing = editingNoteId === task.id;
                return (
                  <div key={task.id} className="task-row">
                    <div className="row-between" style={{ alignItems: "flex-start" }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="row-wrap" style={{ marginBottom: 4 }}>
                          <span className="badge" style={{ background: `${meta.color}1e`, color: meta.color }}>
                            {meta.shortLabel}
                          </span>
                          <span className="badge badge-soft">{task.milestone}</span>
                          <span className="muted small" style={{ color: isOverdue ? "#dc2626" : undefined, fontWeight: isOverdue ? 700 : 500 }}>
                            {new Date(`${task.dueDate}T12:00:00`).toLocaleDateString("fr-FR")}
                            {isOverdue ? " · Retard" : ""}
                          </span>
                        </div>
                        <strong style={{ fontSize: 14.5, display: "block" }}>{task.title}</strong>
                      </div>
                      <div className="row" style={{ gap: 6, flexShrink: 0 }}>
                        <InfoTip title={task.title} description={task.description} />
                        {canManage && (
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ width: 28, height: 28 }}
                            aria-label="Supprimer cette tâche"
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

                    <div className="task-status-group">
                      {(["todo", "in_progress", "blocked", "done"] as TaskStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={!editable}
                          style={{ position: "relative" }}
                          className={`task-status-btn status-${st} ${task.status === st ? "is-active" : ""}`}
                          onClick={() => {
                            if (st === "done" && task.status !== "done") {
                              setBurstMap((p) => ({ ...p, [task.id]: (p[task.id] || 0) + 1 }));
                              triggerHaptic(12);
                            }
                            void onUpdateTask(onboardingCase.id, task.id, { status: st });
                          }}
                        >
                          {STATUS_LABELS[st]}
                          {st === "done" && <CelebrationBurst triggerKey={burstMap[task.id] || 0} size={40} />}
                        </button>
                      ))}
                    </div>

                    {isEditing ? (
                      <div className="stack-sm">
                        <textarea className="textarea" style={{ minHeight: 56 }} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Note de suivi interne…" />
                        <div className="row" style={{ justifyContent: "flex-end" }}>
                          <button type="button" className="btn btn-glass btn-sm" onClick={() => setEditingNoteId(null)}>Annuler</button>
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => { void onUpdateTask(onboardingCase.id, task.id, { note: noteDraft }); setEditingNoteId(null); }}>OK</button>
                        </div>
                      </div>
                    ) : (
                      <div className="row-between">
                        <span className="muted small" style={{ fontStyle: task.note ? "normal" : "italic" }}>
                          {task.note || "Aucune note"}
                        </span>
                        {editable && (
                          <button type="button" className="small" style={{ color: "var(--accent)", fontWeight: 600 }} onClick={() => { setEditingNoteId(task.id); setNoteDraft(task.note || ""); }}>
                            {task.note ? "Modifier" : "Ajouter note"}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: Missions Accueilli */}
        {innerTab === "accueilli" && (
          <div className="stack">
            <div className="row-between">
              <strong style={{ fontSize: 15 }}>Missions transmises à l'accueilli ({nDone}/{newcomerTasks.length})</strong>
              {canManage && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowMissionForm((v) => !v)}>
                  <Plus size={14} /> Mission
                </button>
              )}
            </div>

            {showMissionForm && canManage && (
              <form className="glass-panel stack-sm" style={{ padding: 14 }} onSubmit={handleAddMission}>
                <input className="input" placeholder="Ex : Lire le protocole incendie / Rencontrer l'IDEC…" value={mTitle} onChange={(e) => setMTitle(e.target.value)} required />
                <textarea className="textarea" style={{ minHeight: 58 }} placeholder="Consignes détaillées pour l'accueilli" value={mDesc} onChange={(e) => setMDesc(e.target.value)} />
                <div className="form-grid cols-2">
                  <select className="select" value={mCat} onChange={(e) => setMCat(e.target.value as NewcomerTaskCategory)}>
                    {(Object.keys(NEWCOMER_CATEGORY_META) as NewcomerTaskCategory[]).map((k) => (
                      <option key={k} value={k}>{NEWCOMER_CATEGORY_META[k].emoji} {NEWCOMER_CATEGORY_META[k].label}</option>
                    ))}
                  </select>
                  <select className="select" value={mMilestone} onChange={(e) => setMMilestone(e.target.value as MilestoneKey)}>
                    {MILESTONES.map((m) => <option key={m} value={m}>Échéance {m}</option>)}
                  </select>
                  <input className="input" placeholder="Personne à rencontrer" value={mContact} onChange={(e) => setMContact(e.target.value)} />
                  <input className="input" placeholder="Lieu (ex : Bureau 156)" value={mLocation} onChange={(e) => setMLocation(e.target.value)} />
                </div>
                <div className="row" style={{ justifyContent: "flex-end" }}>
                  <button type="button" className="btn btn-glass btn-sm" onClick={() => setShowMissionForm(false)}>Annuler</button>
                  <button type="submit" className="btn btn-primary btn-sm">Transmettre</button>
                </div>
              </form>
            )}

            <div className="stack-sm">
              {newcomerTasks.map((m) => {
                const meta = NEWCOMER_CATEGORY_META[m.category];
                return (
                  <div key={m.id} className={`mission-card ${m.completed ? "is-done" : ""}`}>
                    <div className="row-between" style={{ alignItems: "flex-start" }}>
                      <div className="row" style={{ gap: 10, alignItems: "flex-start", flex: 1 }}>
                        <button
                          type="button"
                          className={`mission-check-btn ${m.completed ? "is-done" : ""}`}
                          style={{ width: 26, height: 26 }}
                          onClick={() => void onToggleNewcomerTask(onboardingCase.id, m.id, { completed: !m.completed })}
                          aria-label="Basculer statut mission"
                        >
                          {m.completed && <Check size={14} strokeWidth={3} />}
                        </button>
                        <div style={{ minWidth: 0 }}>
                          <div className="row-wrap" style={{ marginBottom: 3 }}>
                            <span className="badge" style={{ background: `${meta.color}1e`, color: meta.color }}>
                              {meta.emoji} {meta.label}
                            </span>
                            <span className="badge badge-soft">{m.milestone}</span>
                          </div>
                          <strong style={{ fontSize: 14.5, display: "block" }}>{m.title}</strong>
                          {m.newcomerNote && (
                            <div className="small mt-1" style={{ color: "var(--accent-strong)", fontWeight: 550 }}>
                              Retour accueilli : « {m.newcomerNote} »
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="row" style={{ gap: 6 }}>
                        {canManage && (
                          <button type="button" className="btn btn-glass btn-sm" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => openApptFromMission(m.title)}>
                            <CalendarPlus size={13} /> RDV
                          </button>
                        )}
                        {canManage && (
                          <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => void onDeleteNewcomerTask(onboardingCase.id, m.id)} aria-label="Supprimer">
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: RDV */}
        {innerTab === "rdv" && (
          <div className="stack">
            <div className="row-between">
              <strong style={{ fontSize: 15 }}>Rendez-vous &amp; points de retour</strong>
              {canManage && (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowApptForm((v) => !v)}>
                  <CalendarPlus size={14} /> Caler un RDV
                </button>
              )}
            </div>

            {showApptForm && canManage && (
              <form className="glass-panel stack-sm" style={{ padding: 14 }} onSubmit={handleAddAppt}>
                <input className="input" placeholder="Ex : Retour sur la prise en main NetVie" value={aTitle} onChange={(e) => setATitle(e.target.value)} required />
                <div className="form-grid cols-2">
                  <input type="date" className="input" value={aDate} onChange={(e) => setADate(e.target.value)} required />
                  <input type="time" className="input" value={aTime} onChange={(e) => setATime(e.target.value)} required />
                  <input className="input" placeholder="Durée (ex : 30 min)" value={aDuration} onChange={(e) => setADuration(e.target.value)} />
                  <input className="input" placeholder="Lieu (ex : Bureau 255)" value={aLocation} onChange={(e) => setALocation(e.target.value)} />
                  <input className="input" placeholder="Avec qui ?" value={aWith} onChange={(e) => setAWith(e.target.value)} />
                  <input className="input" placeholder="Tâche liée (optionnel)" value={aLinkedTask} onChange={(e) => setALinkedTask(e.target.value)} />
                </div>
                <textarea className="textarea" style={{ minHeight: 56 }} placeholder="Ordre du jour / points à aborder" value={aTopic} onChange={(e) => setATopic(e.target.value)} />
                <div className="row" style={{ justifyContent: "flex-end" }}>
                  <button type="button" className="btn btn-glass btn-sm" onClick={() => setShowApptForm(false)}>Annuler</button>
                  <button type="submit" className="btn btn-primary btn-sm">Planifier</button>
                </div>
              </form>
            )}

            <div className="stack-sm">
              {appointments.map((appt) => (
                <div key={appt.id} className="task-row">
                  <div className="row-between" style={{ alignItems: "flex-start" }}>
                    <div>
                      <strong style={{ fontSize: 15, display: "block" }}>{appt.title}</strong>
                      <span className="muted small">
                        {new Date(`${appt.date}T12:00:00`).toLocaleDateString("fr-FR")} à {appt.time} ({appt.duration}) · {appt.location}
                      </span>
                      <span className="muted small" style={{ display: "block" }}>Avec : {appt.withPerson}</span>
                      {appt.topic && <span className="muted small" style={{ display: "block", marginTop: 3 }}>{appt.topic}</span>}
                    </div>
                    {canManage && (
                      <button type="button" className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => void onDeleteAppointment(onboardingCase.id, appt.id)} aria-label="Supprimer RDV">
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <div className="task-status-group">
                    {(["scheduled", "confirmed", "done", "cancelled"] as AppointmentStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={!canManage}
                        className={`task-status-btn status-${st === "confirmed" || st === "done" ? "done" : st === "cancelled" ? "blocked" : "in_progress"} ${appt.status === st ? "is-active" : ""}`}
                        onClick={() => void onUpdateAppointmentStatus(onboardingCase.id, appt.id, st)}
                      >
                        {APPT_STATUS_LABELS[st]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: Accueil & Repas settings */}
        {innerTab === "repas" && welcomeDraft && (
          <form
            className="glass-panel stack-sm"
            style={{ padding: 16 }}
            onSubmit={(e) => {
              e.preventDefault();
              void onUpdateCase(onboardingCase.id, {
                candidateEmail: emailDraft.trim().toLowerCase(),
                welcomeInfo: welcomeDraft,
              });
            }}
          >
            <strong style={{ fontSize: 15 }}>Infos visibles par l'accueilli</strong>
            <div className="field">
              <label htmlFor="edit-email">Email lié à son compte</label>
              <input id="edit-email" type="email" className="input" value={emailDraft} onChange={(e) => setEmailDraft(e.target.value)} placeholder="p.nom@fondation-sjd.fr" />
            </div>
            <div className="form-grid cols-2">
              <div className="field">
                <label htmlFor="edit-wname">Qui l'accueille</label>
                <input id="edit-wname" className="input" value={welcomeDraft.welcomerName} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, welcomerName: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="edit-wtime">Heure d'arrivée</label>
                <input id="edit-wtime" className="input" value={welcomeDraft.arrivalTime} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, arrivalTime: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="edit-wpoint">Lieu de rendez-vous</label>
                <input id="edit-wpoint" className="input" value={welcomeDraft.meetingPoint} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, meetingPoint: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="edit-mtime">Horaire repas</label>
                <input id="edit-mtime" className="input" value={welcomeDraft.mealTime} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, mealTime: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="edit-mloc">Lieu repas</label>
                <input id="edit-mloc" className="input" value={welcomeDraft.mealLocation} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, mealLocation: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="edit-mwith">Avec qui il/elle mange</label>
                <input id="edit-mwith" className="input" value={welcomeDraft.mealCompanions} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, mealCompanions: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="edit-wmsg">Mot de bienvenue</label>
              <textarea id="edit-wmsg" className="textarea" value={welcomeDraft.welcomeMessage} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, welcomeMessage: e.target.value })} />
            </div>
            {canManage && (
              <div className="row" style={{ justifyContent: "flex-end" }}>
                <button type="submit" className="btn btn-primary btn-sm">Enregistrer</button>
              </div>
            )}
          </form>
        )}
      </div>
    </GlassSheet>
  );
}

import { useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CalendarPlus,
  Check,
  Copy,
  KeyRound,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { DualProgressRings } from "./DualProgressRings";
import { CelebrationBurst, triggerHaptic } from "./CelebrationBurst";
import { InfoTip } from "./InfoTip";
import {
  DEFAULT_NEWCOMER_MODULES,
  MILESTONE_OFFSETS,
  NEWCOMER_CATEGORY_META,
  STAKEHOLDERS,
  STAKEHOLDER_MAP,
  addDaysISO,
  buildDefaultWelcomeInfo,
} from "../data/onboardingTemplates";
import { buildWelcomeEmailDraft, generateTempPassword } from "../services/authService";
import type {
  AppointmentStatus,
  CaseQuiz,
  MilestoneKey,
  NewcomerModulesConfig,
  NewcomerTask,
  NewcomerTaskCategory,
  OnboardingAppointment,
  OnboardingCase,
  OnboardingTask,
  QuizQuestion,
  StakeholderKey,
  TaskStatus,
  WelcomeInfo,
} from "../types/models";

interface CaseDetailSheetProps {
  onboardingCase: OnboardingCase | null;
  tasks: OnboardingTask[];
  newcomerTasks: NewcomerTask[];
  appointments: OnboardingAppointment[];
  quizzes: CaseQuiz[];
  isLiveSync: boolean;
  canManage: boolean;
  canUpdateTask: (task: OnboardingTask) => boolean;
  onUpdateCase: (
    caseId: string,
    patch: Partial<
      Pick<
        OnboardingCase,
        "candidateEmail" | "welcomeInfo" | "tutorName" | "managerName" | "enabledModules"
      >
    >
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
  onUpsertQuiz: (
    caseId: string,
    quiz: Omit<CaseQuiz, "id" | "caseId" | "updatedAt">,
    quizId?: string
  ) => Promise<void>;
  onDeleteQuiz: (caseId: string, quizId: string) => Promise<void>;
  onResetQuizzes: (caseId: string) => Promise<void>;
  onProvisionAccount: (
    caseId: string,
    email: string,
    password: string
  ) => Promise<{ uid: string; email: string; password: string }>;
  onSendPasswordReset: (email: string) => Promise<void>;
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

const MODULE_LABELS: Array<{ key: keyof NewcomerModulesConfig; label: string; hint: string }> = [
  { key: "showWelcomeCard", label: "Qui vous accueille", hint: "Carte contact cadre & horaire J0" },
  { key: "showMealCard", label: "Temps de repas", hint: "Horaire, lieu et convives" },
  { key: "showAppointments", label: "Mes rendez-vous", hint: "Points de retour planifiés" },
  { key: "showMissions", label: "Mes missions", hint: "Tâches d'arrivée à valider" },
  { key: "showTeamPrep", label: "Préparation des équipes", hint: "Avancement RH, DSI, Logistique…" },
  { key: "showQuizzes", label: "Quiz découverte", hint: "Mini-quiz interactifs MAS" },
  { key: "show3DBackground", label: "Plan 3D en fond d'accueil", hint: "Bâtiment translucide en rotation" },
];

const QUIZ_ACCENTS = ["#0ea5e9", "#10b981", "#6366f1", "#f59e0b", "#ec4899", "#0d9488"];
const MILESTONES: MilestoneKey[] = ["J-15", "J-7", "J-1", "J0", "J+7", "J+30", "J+60"];

function emptyQuizDraft(nextOrder: number): Omit<CaseQuiz, "id" | "caseId" | "updatedAt"> {
  return {
    title: "",
    shortTitle: "",
    emoji: "🎯",
    accent: "#0ea5e9",
    description: "",
    enabled: true,
    sortOrder: nextOrder,
    questions: [
      {
        id: `q-${Date.now()}`,
        question: "",
        options: ["", "", "", ""],
        correctIndex: 0,
        explanation: "",
      },
    ],
  };
}

export function CaseDetailSheet({
  onboardingCase,
  tasks,
  newcomerTasks,
  appointments,
  quizzes,
  isLiveSync,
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
  onUpsertQuiz,
  onDeleteQuiz,
  onResetQuizzes,
  onProvisionAccount,
  onSendPasswordReset,
  onDeleteCase,
  onOpenNewcomerPreview,
  onClose,
}: CaseDetailSheetProps) {
  const [innerTab, setInnerTab] = useState<"equipes" | "accueilli" | "rdv" | "quiz" | "repas">(
    "equipes"
  );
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

  // Welcome / Meal / Access state
  const [emailDraft, setEmailDraft] = useState("");
  const [welcomeDraft, setWelcomeDraft] = useState<WelcomeInfo | null>(null);
  const [provisionEmail, setProvisionEmail] = useState("");
  const [provisionPwd, setProvisionPwd] = useState(() => generateTempPassword());
  const [provisioning, setProvisioning] = useState(false);
  const [provisionError, setProvisionError] = useState<string | null>(null);
  const [provisionedCreds, setProvisionedCreds] = useState<{ email: string; password: string } | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Quiz editor state
  const [editingQuizId, setEditingQuizId] = useState<string | "new" | null>(null);
  const [quizDraft, setQuizDraft] = useState<Omit<CaseQuiz, "id" | "caseId" | "updatedAt"> | null>(
    null
  );
  const [quizError, setQuizError] = useState<string | null>(null);
  const [savingQuiz, setSavingQuiz] = useState(false);

  useEffect(() => {
    if (!onboardingCase) return;
    setInnerTab("equipes");
    setEmailDraft(onboardingCase.candidateEmail || "");
    setProvisionEmail(onboardingCase.candidateEmail || "");
    setProvisionPwd(generateTempPassword());
    setProvisionError(null);
    setProvisionedCreds(null);
    setEditingQuizId(null);
    setQuizDraft(null);
    setQuizError(null);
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

  const modules: NewcomerModulesConfig = onboardingCase.enabledModules || DEFAULT_NEWCOMER_MODULES;
  const doneCount = tasks.filter((t) => t.status === "done").length;
  const blockedCount = tasks.filter((t) => t.status === "blocked").length;
  const teamPct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;

  const nDone = newcomerTasks.filter((t) => t.completed).length;
  const nPct = newcomerTasks.length ? Math.round((nDone / newcomerTasks.length) * 100) : 0;

  const filteredTasks = tasks.filter(
    (t) => stakeholderFilter === "ALL" || t.stakeholder === stakeholderFilter
  );

  const todayISO = new Date().toISOString().slice(0, 10);

  const handleToggleModule = (key: keyof NewcomerModulesConfig) => {
    if (!canManage) return;
    const next: NewcomerModulesConfig = { ...modules, [key]: !modules[key] };
    void onUpdateCase(onboardingCase.id, { enabledModules: next });
  };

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

  const startEditQuiz = (q: CaseQuiz) => {
    setEditingQuizId(q.id);
    setQuizError(null);
    setQuizDraft({
      title: q.title,
      shortTitle: q.shortTitle,
      emoji: q.emoji,
      accent: q.accent,
      description: q.description,
      enabled: q.enabled,
      sortOrder: q.sortOrder,
      questions: q.questions.map((item) => ({ ...item, options: [...item.options] })),
    });
  };

  const startNewQuiz = () => {
    setEditingQuizId("new");
    setQuizError(null);
    setQuizDraft(emptyQuizDraft(quizzes.length + 1));
  };

  const updateQuestion = (qIdx: number, patch: Partial<QuizQuestion>) => {
    if (!quizDraft) return;
    const nextQuestions = quizDraft.questions.map((item, i) =>
      i === qIdx ? { ...item, ...patch } : item
    );
    setQuizDraft({ ...quizDraft, questions: nextQuestions });
  };

  const updateOption = (qIdx: number, oIdx: number, value: string) => {
    if (!quizDraft) return;
    const nextQuestions = quizDraft.questions.map((item, i) => {
      if (i !== qIdx) return item;
      const nextOpts = item.options.map((opt, j) => (j === oIdx ? value : opt));
      return { ...item, options: nextOpts };
    });
    setQuizDraft({ ...quizDraft, questions: nextQuestions });
  };

  const handleSaveQuiz = async (e: FormEvent) => {
    e.preventDefault();
    if (!quizDraft) return;
    setQuizError(null);
    if (!quizDraft.title.trim()) {
      setQuizError("Veuillez donner un titre au quiz.");
      return;
    }
    const cleanQuestions = quizDraft.questions
      .filter((q) => q.question.trim())
      .map((q, idx) => {
        const cleanOpts = q.options.map((o) => o.trim()).filter(Boolean);
        return {
          id: q.id || `q-${Date.now()}-${idx}`,
          question: q.question.trim(),
          options: cleanOpts.length >= 2 ? cleanOpts : ["Oui", "Non"],
          correctIndex: Math.min(Math.max(0, q.correctIndex), Math.max(0, cleanOpts.length - 1)),
          explanation: q.explanation.trim(),
        };
      });
    if (cleanQuestions.length === 0) {
      setQuizError("Ajoutez au moins une question avec un intitulé.");
      return;
    }
    setSavingQuiz(true);
    try {
      await onUpsertQuiz(
        onboardingCase.id,
        {
          ...quizDraft,
          title: quizDraft.title.trim(),
          shortTitle: quizDraft.shortTitle.trim() || quizDraft.title.trim().slice(0, 16),
          questions: cleanQuestions,
        },
        editingQuizId === "new" ? undefined : editingQuizId || undefined
      );
      setEditingQuizId(null);
      setQuizDraft(null);
    } catch (err: unknown) {
      setQuizError(err instanceof Error ? err.message : "Erreur lors de l'enregistrement du quiz.");
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleProvision = async (e: FormEvent) => {
    e.preventDefault();
    setProvisionError(null);
    if (!provisionEmail.trim()) {
      setProvisionError("Veuillez saisir une adresse email.");
      return;
    }
    if (provisionPwd.trim().length < 6) {
      setProvisionError("Le mot de passe temporaire doit contenir au moins 6 caractères.");
      return;
    }
    setProvisioning(true);
    try {
      const res = await onProvisionAccount(
        onboardingCase.id,
        provisionEmail.trim().toLowerCase(),
        provisionPwd.trim()
      );
      setEmailDraft(res.email);
      setProvisionedCreds({ email: res.email, password: res.password });
    } catch (err: unknown) {
      setProvisionError(
        err instanceof Error ? err.message : "Impossible de créer les identifiants."
      );
    } finally {
      setProvisioning(false);
    }
  };

  const currentWelcome =
    welcomeDraft ||
    onboardingCase.welcomeInfo ||
    buildDefaultWelcomeInfo(
      onboardingCase.managerName,
      onboardingCase.tutorName,
      onboardingCase.unit
    );

  const welcomeMailDraft =
    provisionedCreds || onboardingCase.candidateEmail
      ? buildWelcomeEmailDraft({
          fullName: onboardingCase.fullName,
          email: provisionedCreds?.email || onboardingCase.candidateEmail || "",
          password: provisionedCreds?.password,
          startDate: onboardingCase.startDate,
          arrivalTime: currentWelcome.arrivalTime,
          meetingPoint: currentWelcome.meetingPoint,
        })
      : null;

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
          <strong>
            {new Date(`${onboardingCase.startDate}T12:00:00`).toLocaleDateString("fr-FR")}
          </strong>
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
                  <span
                    className="ring-legend-dot"
                    style={{ background: "linear-gradient(135deg,#0a84ff,#10b981)" }}
                  />
                  <span>
                    <strong>Accueilli :</strong> {nDone}/{newcomerTasks.length} ({nPct}%)
                  </span>
                </div>
                <div className="row" style={{ gap: 7 }}>
                  <span
                    className="ring-legend-dot"
                    style={{ background: "linear-gradient(135deg,#6366f1,#38bdf8)" }}
                  />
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

        {/* 5-tab Segmented Control */}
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
          <button type="button" className={innerTab === "quiz" ? "is-active" : ""} onClick={() => setInnerTab("quiz")}>
            Quiz
          </button>
          <button type="button" className={innerTab === "repas" ? "is-active" : ""} onClick={() => setInnerTab("repas")}>
            Accès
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

        {/* TAB 4: Quiz & Modules modulables */}
        {innerTab === "quiz" && (
          <div className="stack">
            {/* Modules Toggles */}
            <div className="glass-panel stack-sm" style={{ padding: 14 }}>
              <strong style={{ fontSize: 15 }}>Modules visibles par l'accueilli</strong>
              <span className="muted small">
                Activez ou masquez librement chaque bloc de son espace personnel.
              </span>
              <div className="stack-sm mt-1">
                {MODULE_LABELS.map((item) => {
                  const isOn = modules[item.key];
                  return (
                    <div
                      key={item.key}
                      className="row-between"
                      style={{
                        padding: "8px 10px",
                        borderRadius: 12,
                        background: "var(--glass-chip)",
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: 13.5, display: "block" }}>{item.label}</strong>
                        <span className="muted small">{item.hint}</span>
                      </div>
                      <button
                        type="button"
                        disabled={!canManage}
                        className={`ios-switch ${isOn ? "is-on" : ""}`}
                        role="switch"
                        aria-checked={isOn}
                        aria-label={item.label}
                        onClick={() => handleToggleModule(item.key)}
                      >
                        <span className="ios-switch-thumb" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quiz List / Inline Editor */}
            <div className="glass-panel stack-sm" style={{ padding: 14 }}>
              <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
                <strong style={{ fontSize: 15 }}>Quiz personnalisés ({quizzes.length})</strong>
                {canManage && !quizDraft && (
                  <div className="row-wrap">
                    <button
                      type="button"
                      className="btn btn-glass btn-sm"
                      onClick={() => {
                        if (window.confirm("Réinitialiser avec les 4 quiz MAS par défaut ?")) {
                          void onResetQuizzes(onboardingCase.id);
                        }
                      }}
                    >
                      <RotateCcw size={13} /> Modèles MAS
                    </button>
                    <button type="button" className="btn btn-primary btn-sm" onClick={startNewQuiz}>
                      <Plus size={14} /> Quiz
                    </button>
                  </div>
                )}
              </div>

              {quizDraft ? (
                <form className="stack-sm mt-1" onSubmit={handleSaveQuiz}>
                  <div className="form-grid cols-2">
                    <div className="field">
                      <label>Titre du quiz</label>
                      <input
                        className="input"
                        placeholder="Ex : Repères Unité 1"
                        value={quizDraft.title}
                        onChange={(e) => setQuizDraft({ ...quizDraft, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="field">
                      <label>Titre court</label>
                      <input
                        className="input"
                        placeholder="Ex : Unité 1"
                        value={quizDraft.shortTitle}
                        onChange={(e) => setQuizDraft({ ...quizDraft, shortTitle: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-grid cols-2">
                    <div className="field">
                      <label>Emoji</label>
                      <input
                        className="input"
                        value={quizDraft.emoji}
                        maxLength={4}
                        onChange={(e) => setQuizDraft({ ...quizDraft, emoji: e.target.value })}
                      />
                    </div>
                    <div className="field">
                      <label>Couleur</label>
                      <div className="row-wrap" style={{ paddingTop: 6 }}>
                        {QUIZ_ACCENTS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`Couleur ${hex}`}
                            onClick={() => setQuizDraft({ ...quizDraft, accent: hex })}
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: "50%",
                              background: hex,
                              border:
                                quizDraft.accent === hex
                                  ? "3px solid var(--text-primary)"
                                  : "2px solid transparent",
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="field">
                    <label>Description courte</label>
                    <input
                      className="input"
                      placeholder="Ce que l'accueilli va apprendre…"
                      value={quizDraft.description}
                      onChange={(e) => setQuizDraft({ ...quizDraft, description: e.target.value })}
                    />
                  </div>

                  {/* Questions Editor */}
                  <div className="stack-sm">
                    <div className="row-between">
                      <strong style={{ fontSize: 13.5 }}>
                        Questions ({quizDraft.questions.length}/15)
                      </strong>
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        disabled={quizDraft.questions.length >= 15}
                        onClick={() =>
                          setQuizDraft({
                            ...quizDraft,
                            questions: [
                              ...quizDraft.questions,
                              {
                                id: `q-${Date.now()}`,
                                question: "",
                                options: ["", "", "", ""],
                                correctIndex: 0,
                                explanation: "",
                              },
                            ],
                          })
                        }
                      >
                        <Plus size={13} /> Question
                      </button>
                    </div>

                    {quizDraft.questions.map((q, qIdx) => (
                      <div key={q.id} className="quiz-editor-card">
                        <div className="row-between">
                          <strong className="small">Question {qIdx + 1}</strong>
                          {quizDraft.questions.length > 1 && (
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 26, height: 26 }}
                              aria-label="Supprimer cette question"
                              onClick={() =>
                                setQuizDraft({
                                  ...quizDraft,
                                  questions: quizDraft.questions.filter((_, i) => i !== qIdx),
                                })
                              }
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                        <input
                          className="input"
                          placeholder="Intitulé de la question…"
                          value={q.question}
                          onChange={(e) => updateQuestion(qIdx, { question: e.target.value })}
                          required
                        />
                        <div className="stack-sm">
                          {q.options.map((opt, oIdx) => (
                            <div key={oIdx} className="row" style={{ gap: 8 }}>
                              <button
                                type="button"
                                className={`badge ${q.correctIndex === oIdx ? "" : "badge-soft"}`}
                                style={
                                  q.correctIndex === oIdx
                                    ? { background: "#10b981", color: "#fff", cursor: "pointer" }
                                    : { cursor: "pointer" }
                                }
                                onClick={() => updateQuestion(qIdx, { correctIndex: oIdx })}
                                title="Définir comme bonne réponse"
                              >
                                {q.correctIndex === oIdx ? "✓ " : ""}
                                {String.fromCharCode(65 + oIdx)}
                              </button>
                              <input
                                className="input"
                                placeholder={`Réponse ${String.fromCharCode(65 + oIdx)}`}
                                value={opt}
                                onChange={(e) => updateOption(qIdx, oIdx, e.target.value)}
                              />
                            </div>
                          ))}
                        </div>
                        <input
                          className="input"
                          placeholder="Explication affichée après la réponse"
                          value={q.explanation}
                          onChange={(e) => updateQuestion(qIdx, { explanation: e.target.value })}
                        />
                      </div>
                    ))}
                  </div>

                  {quizError && (
                    <span className="small" style={{ color: "#dc2626", fontWeight: 600 }}>
                      {quizError}
                    </span>
                  )}

                  <div className="row" style={{ justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="btn btn-glass btn-sm"
                      onClick={() => {
                        setEditingQuizId(null);
                        setQuizDraft(null);
                      }}
                    >
                      Annuler
                    </button>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={savingQuiz}>
                      {savingQuiz ? "Sauvegarde…" : "Enregistrer le quiz"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="stack-sm">
                  {quizzes.length === 0 ? (
                    <span className="muted small">
                      Aucun quiz configuré. Cliquez sur « Modèles MAS » ou « + Quiz ».
                    </span>
                  ) : (
                    quizzes.map((q) => (
                      <div key={q.id} className="quiz-editor-card">
                        <div className="row-between" style={{ gap: 8 }}>
                          <div className="row" style={{ gap: 10, minWidth: 0 }}>
                            <span style={{ fontSize: 22 }}>{q.emoji}</span>
                            <div style={{ minWidth: 0 }}>
                              <strong style={{ fontSize: 14, display: "block" }}>{q.title}</strong>
                              <span className="muted small">
                                {q.questions.length} question{q.questions.length > 1 ? "s" : ""}
                              </span>
                            </div>
                          </div>
                          <div className="row" style={{ gap: 6, flexShrink: 0 }}>
                            {canManage && (
                              <>
                                <button
                                  type="button"
                                  className={`ios-switch ${q.enabled ? "is-on" : ""}`}
                                  role="switch"
                                  aria-checked={q.enabled}
                                  aria-label={`Activer ${q.title}`}
                                  onClick={() =>
                                    void onUpsertQuiz(
                                      onboardingCase.id,
                                      {
                                        title: q.title,
                                        shortTitle: q.shortTitle,
                                        emoji: q.emoji,
                                        accent: q.accent,
                                        description: q.description,
                                        enabled: !q.enabled,
                                        sortOrder: q.sortOrder,
                                        questions: q.questions,
                                      },
                                      q.id
                                    )
                                  }
                                >
                                  <span className="ios-switch-thumb" />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  style={{ width: 30, height: 30 }}
                                  aria-label="Modifier le quiz"
                                  onClick={() => startEditQuiz(q)}
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="icon-btn"
                                  style={{ width: 30, height: 30 }}
                                  aria-label="Supprimer le quiz"
                                  onClick={() => {
                                    if (window.confirm(`Supprimer le quiz « ${q.title} » ?`)) {
                                      void onDeleteQuiz(onboardingCase.id, q.id);
                                    }
                                  }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: Accès & Accueil/Repas */}
        {innerTab === "repas" && welcomeDraft && (
          <div className="stack">
            {/* Access & Email Handoff Card */}
            <div className={provisionedCreds || onboardingCase.linkedUid ? "credentials-box" : "glass-panel stack-sm"} style={provisionedCreds || onboardingCase.linkedUid ? undefined : { padding: 16 }}>
              <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
                <div className="row" style={{ gap: 8 }}>
                  <KeyRound size={17} style={{ color: onboardingCase.linkedUid ? "#059669" : "var(--accent)" }} />
                  <strong style={{ fontSize: 15 }}>
                    {onboardingCase.linkedUid ? "Compte accueilli actif" : "Créer les identifiants (ID + MDP)"}
                  </strong>
                </div>
                <span
                  className="badge"
                  style={{
                    background: onboardingCase.linkedUid ? "rgba(16,185,129,0.2)" : "var(--glass-chip)",
                    color: onboardingCase.linkedUid ? "#047857" : "var(--text-secondary)",
                  }}
                >
                  {onboardingCase.linkedUid ? "✓ Relié" : "Non créé"}
                </span>
              </div>

              {provisionedCreds ? (
                <div className="stack-sm">
                  <div className="credentials-row">
                    <span>ID : {provisionedCreds.email}</span>
                  </div>
                  <div className="credentials-row">
                    <span>MDP : {provisionedCreds.password}</span>
                  </div>
                  <span className="muted small">
                    Notez ou envoyez ce mot de passe maintenant : il n'est pas stocké en clair.
                  </span>
                  {welcomeMailDraft && (
                    <div className="row-wrap">
                      <a href={welcomeMailDraft.mailtoUrl} className="btn btn-primary btn-sm">
                        <Mail size={14} /> Envoyer par mail
                      </a>
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        onClick={() => {
                          void navigator.clipboard?.writeText(welcomeMailDraft.body).then(() => {
                            setCopiedCreds(true);
                            window.setTimeout(() => setCopiedCreds(false), 2400);
                          });
                        }}
                      >
                        {copiedCreds ? <Check size={14} /> : <Copy size={14} />}
                        {copiedCreds ? "Copié !" : "Copier le message"}
                      </button>
                    </div>
                  )}
                </div>
              ) : onboardingCase.linkedUid ? (
                <div className="stack-sm">
                  <span className="muted small">
                    Email relié : <strong>{onboardingCase.candidateEmail || "—"}</strong>
                  </span>
                  <div className="row-wrap">
                    {welcomeMailDraft && (
                      <a href={welcomeMailDraft.mailtoUrl} className="btn btn-primary btn-sm">
                        <Mail size={14} /> Préparer mail d'accueil
                      </a>
                    )}
                    {canManage && isLiveSync && onboardingCase.candidateEmail && (
                      <button
                        type="button"
                        className="btn btn-glass btn-sm"
                        onClick={() => void onSendPasswordReset(onboardingCase.candidateEmail || "")}
                      >
                        <RefreshCw size={14} /> Réinitialiser le MDP
                      </button>
                    )}
                  </div>
                </div>
              ) : canManage ? (
                <form className="stack-sm" onSubmit={handleProvision}>
                  <span className="muted small">
                    Créez son compte « Nouvel arrivant » sans vous déconnecter, puis envoyez-lui ses
                    identifiants par mail en 1 clic.
                  </span>
                  <div className="form-grid cols-2">
                    <div className="field">
                      <label htmlFor="prov-email">Identifiant (email)</label>
                      <input
                        id="prov-email"
                        type="email"
                        className="input"
                        autoCapitalize="none"
                        placeholder="prenom.nom@fondation-sjd.fr"
                        value={provisionEmail}
                        onChange={(e) => setProvisionEmail(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="prov-pwd">Mot de passe temporaire</label>
                      <div className="row" style={{ gap: 8 }}>
                        <input
                          id="prov-pwd"
                          className="input"
                          style={{ fontFamily: "var(--font-mono)" }}
                          value={provisionPwd}
                          onChange={(e) => setProvisionPwd(e.target.value)}
                          required
                        />
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="Générer un nouveau mot de passe"
                          onClick={() => setProvisionPwd(generateTempPassword())}
                        >
                          <RefreshCw size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                  {provisionError && (
                    <span className="small" style={{ color: "#dc2626", fontWeight: 600 }}>
                      {provisionError}
                    </span>
                  )}
                  <div className="row" style={{ justifyContent: "flex-end" }}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={provisioning}>
                      <KeyRound size={14} />
                      {provisioning ? "Création…" : "Créer les accès (ID + MDP)"}
                    </button>
                  </div>
                </form>
              ) : null}
            </div>

            {/* Jour J & Repas Edit Form */}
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
                  <label htmlFor="edit-wrole">Rôle d'accueil</label>
                  <input id="edit-wrole" className="input" value={welcomeDraft.welcomerRole} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, welcomerRole: e.target.value })} />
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
              </div>
              <div className="field">
                <label htmlFor="edit-mwith">Avec qui il/elle mange</label>
                <input id="edit-mwith" className="input" value={welcomeDraft.mealCompanions} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, mealCompanions: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="edit-mnote">Note repas (commande, vacataires…)</label>
                <input id="edit-mnote" className="input" value={welcomeDraft.mealNote} onChange={(e) => setWelcomeDraft({ ...welcomeDraft, mealNote: e.target.value })} />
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
          </div>
        )}
      </div>
    </GlassSheet>
  );
}

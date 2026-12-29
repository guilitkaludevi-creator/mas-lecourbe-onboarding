import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  MessageSquare,
  Sparkles,
  UserCheck,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { DualProgressRings } from "../components/DualProgressRings";
import { CelebrationBurst, triggerHaptic } from "../components/CelebrationBurst";
import { MasQuizRunner } from "../components/MasQuizRunner";
import { InfoTip } from "../components/InfoTip";
import {
  DEFAULT_NEWCOMER_MODULES,
  NEWCOMER_CATEGORY_META,
  STAKEHOLDERS,
  buildDefaultWelcomeInfo,
} from "../data/onboardingTemplates";
import { MAS_QUIZZES } from "../data/masQuizzes";
import type {
  CaseQuiz,
  NewcomerTask,
  NewcomerTaskCategory,
  OnboardingAppointment,
  OnboardingCase,
  OnboardingTask,
  QuizResultMap,
} from "../types/models";

interface NewcomerPageProps {
  cases: OnboardingCase[];
  selectedCaseId: string | null;
  onSelectCaseId: (caseId: string) => void;
  showCaseSwitcher: boolean;
  isLiveSync: boolean;
  tasksByCase: Record<string, OnboardingTask[]>;
  newcomerTasksByCase: Record<string, NewcomerTask[]>;
  appointmentsByCase: Record<string, OnboardingAppointment[]>;
  quizzesByCase: Record<string, CaseQuiz[]>;
  quizScores: QuizResultMap;
  onSaveQuizScore: (quizId: string, score: number, total: number) => void;
  onToggleNewcomerTask: (
    caseId: string,
    taskId: string,
    patch: { completed?: boolean; newcomerNote?: string }
  ) => Promise<void>;
  onConfirmAppointment: (caseId: string, apptId: string) => Promise<void>;
  onGoToAccount: () => void;
}

type InnerTab = "jourj" | "missions" | "equipes" | "quiz";

function formatDayBadge(dateStr: string): { month: string; day: string; weekday: string } {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return { month: "—", day: "—", weekday: "" };
  return {
    month: d.toLocaleDateString("fr-FR", { month: "short" }).replace(".", ""),
    day: String(d.getDate()),
    weekday: d.toLocaleDateString("fr-FR", { weekday: "long" }),
  };
}

function getCountdownLabel(startDate: string): string {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const target = new Date(`${startDate}T12:00:00`);
  if (Number.isNaN(target.getTime())) return "Bienvenue";
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diffDays > 0) return `J-${diffDays} avant votre arrivée`;
  if (diffDays === 0) return "C'est votre Jour J !";
  return `J+${Math.abs(diffDays)} · Bienvenue à bord`;
}

export function NewcomerPage({
  cases,
  selectedCaseId,
  onSelectCaseId,
  showCaseSwitcher,
  isLiveSync,
  tasksByCase,
  newcomerTasksByCase,
  appointmentsByCase,
  quizzesByCase,
  quizScores,
  onSaveQuizScore,
  onToggleNewcomerTask,
  onConfirmAppointment,
  onGoToAccount,
}: NewcomerPageProps) {
  const [innerTab, setInnerTab] = useState<InnerTab>("jourj");
  const [catFilter, setCatFilter] = useState<NewcomerTaskCategory | "ALL">("ALL");
  const [burstMap, setBurstMap] = useState<Record<string, number>>({});
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [apptBurstMap, setApptBurstMap] = useState<Record<string, number>>({});

  const activeCase =
    cases.find((c) => c.id === selectedCaseId) ||
    cases.find((c) => c.status !== "archived") ||
    null;

  const teamTasks = activeCase ? tasksByCase[activeCase.id] || [] : [];
  const missions = activeCase ? newcomerTasksByCase[activeCase.id] || [] : [];
  const appointments = activeCase ? appointmentsByCase[activeCase.id] || [] : [];
  const modules = activeCase?.enabledModules || DEFAULT_NEWCOMER_MODULES;
  const caseQuizzes = activeCase ? quizzesByCase[activeCase.id] : undefined;
  const activeQuizzes = useMemo(() => {
    if (caseQuizzes && caseQuizzes.length > 0) {
      return caseQuizzes.filter((q) => q.enabled && q.questions.length > 0);
    }
    if (caseQuizzes && caseQuizzes.length === 0 && isLiveSync) {
      return [];
    }
    return MAS_QUIZZES;
  }, [caseQuizzes, isLiveSync]);

  const showJourJ = modules.showWelcomeCard || modules.showMealCard || modules.showAppointments;
  const visibleTabs = useMemo(() => {
    const tabs: Array<{ id: InnerTab; label: string }> = [];
    if (showJourJ) tabs.push({ id: "jourj", label: "Jour J" });
    if (modules.showMissions) tabs.push({ id: "missions", label: "Missions" });
    if (modules.showTeamPrep) tabs.push({ id: "equipes", label: "Équipes" });
    if (modules.showQuizzes) tabs.push({ id: "quiz", label: "Quiz" });
    return tabs;
  }, [showJourJ, modules.showMissions, modules.showTeamPrep, modules.showQuizzes]);

  const effectiveTab: InnerTab = visibleTabs.some((t) => t.id === innerTab)
    ? innerTab
    : visibleTabs[0]?.id || "jourj";

  const missionsDone = missions.filter((m) => m.completed).length;
  const missionsPct = missions.length ? Math.round((missionsDone / missions.length) * 100) : 0;

  const teamDone = teamTasks.filter((t) => t.status === "done").length;
  const teamPct = teamTasks.length ? Math.round((teamDone / teamTasks.length) * 100) : 0;

  const filteredMissions = useMemo(
    () => (catFilter === "ALL" ? missions : missions.filter((m) => m.category === catFilter)),
    [missions, catFilter]
  );

  if (!activeCase) {
    return (
      <div className="stack" style={{ gap: 18 }}>
        <div>
          <span className="eyebrow">Espace accueilli</span>
          <h1 className="page-title">Mon parcours d'arrivée</h1>
        </div>

        <div className="glass-strong" style={{ padding: 26, textAlign: "center" }}>
          <Sparkles size={32} style={{ color: "var(--accent)", marginBottom: 10 }} />
          <strong style={{ fontSize: 18, display: "block" }}>
            Aucun parcours personnalisé n'est encore relié à votre compte
          </strong>
          <p className="muted mt-1" style={{ maxWidth: 460, margin: "8px auto 18px" }}>
            Dès que le cadre recruteur associe votre adresse email à votre dossier d'arrivée, vous
            verrez ici votre accueil, vos repas, vos RDV, vos missions et la préparation des
            équipes.
          </p>
          <div className="row-wrap" style={{ justifyContent: "center" }}>
            {!isLiveSync && (
              <button type="button" className="btn btn-primary" onClick={onGoToAccount}>
                Se connecter
              </button>
            )}
            <button type="button" className="btn btn-glass" onClick={() => setInnerTab("quiz")}>
              Tester les Quiz MAS
            </button>
          </div>
        </div>

        <MasQuizRunner quizScores={quizScores} onSaveScore={onSaveQuizScore} />
      </div>
    );
  }

  const welcome =
    activeCase.welcomeInfo ||
    buildDefaultWelcomeInfo(activeCase.managerName, activeCase.tutorName, activeCase.unit);

  const welcomerInitials = welcome.welcomerName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "M";

  const handleCheckMission = (mission: NewcomerTask) => {
    const nextCompleted = !mission.completed;
    if (nextCompleted) {
      setBurstMap((prev) => ({ ...prev, [mission.id]: (prev[mission.id] || 0) + 1 }));
      triggerHaptic([12, 28, 16]);
    }
    void onToggleNewcomerTask(activeCase.id, mission.id, { completed: nextCompleted });
  };

  const handleConfirmAppt = (appt: OnboardingAppointment) => {
    setApptBurstMap((prev) => ({ ...prev, [appt.id]: (prev[appt.id] || 0) + 1 }));
    triggerHaptic([12, 25]);
    void onConfirmAppointment(activeCase.id, appt.id);
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      {/* Optional switcher for Admin / Cadre previewing newcomer screens */}
      {showCaseSwitcher && cases.length > 1 && (
        <div className="row-between" style={{ flexWrap: "wrap", gap: 8 }}>
          <span className="badge badge-soft">
            {isLiveSync ? "Aperçu vue accueilli" : "Mode démo — Vue accueilli"}
          </span>
          <select
            className="select"
            style={{ width: "auto", minWidth: 220, padding: "7px 12px", fontSize: 13.5 }}
            aria-label="Choisir l'arrivant à afficher"
            value={activeCase.id}
            onChange={(e) => onSelectCaseId(e.target.value)}
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} — {c.unit}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Apple-style Hero with Activity Rings */}
      <section className="glass-strong newcomer-hero">
        <div>
          <span className="countdown-pill">
            <Sparkles size={13} />
            {getCountdownLabel(activeCase.startDate)}
          </span>
          <div className="title-row mt-1">
            <h1 className="page-title">
              Bonjour {activeCase.fullName.replace(/\s*\(Démo\)/i, "")}
            </h1>
            <InfoTip
              title="Votre espace d'accueil"
              description="Tout est réuni pour votre arrivée : qui vous accueille, votre repas, vos RDV, vos missions à valider, l'avancement des équipes de la MAS et des mini-quiz pour prendre vos marques rapidement."
            />
          </div>
          <p className="page-subtitle">
            {activeCase.jobRoleTitle} · {activeCase.unit}
          </p>

          <div className="row-wrap mt-3">
            <div className="ring-legend">
              {modules.showMissions && (
                <div className="row" style={{ gap: 7 }}>
                  <span className="ring-legend-dot" style={{ background: "linear-gradient(135deg,#0a84ff,#10b981)" }} />
                  <span>
                    <strong>Mes missions :</strong> {missionsDone}/{missions.length} ({missionsPct}%)
                  </span>
                </div>
              )}
              {modules.showTeamPrep && (
                <div className="row" style={{ gap: 7 }}>
                  <span className="ring-legend-dot" style={{ background: "linear-gradient(135deg,#6366f1,#38bdf8)" }} />
                  <span>
                    <strong>Préparation MAS :</strong> {teamDone}/{teamTasks.length} ({teamPct}%)
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <DualProgressRings outerPct={missionsPct} innerPct={teamPct} size={118} />
      </section>

      {/* Segmented Control */}
      {visibleTabs.length > 0 && (
        <div className="segmented" role="tablist" aria-label="Sections de mon parcours">
          {visibleTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              className={effectiveTab === t.id ? "is-active" : ""}
              onClick={() => setInnerTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        {effectiveTab === "jourj" && showJourJ && (
          <motion.div
            key="jourj"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", bounce: 0, duration: 0.26 }}
            className="stack"
          >
            {(modules.showWelcomeCard || modules.showMealCard) && (
            <div className="cards-grid">
              {/* Contact Poster: Who welcomes you */}
              {modules.showWelcomeCard && (
              <div className="welcome-poster">
                <div className="compact-card-head">
                  <span className="eyebrow">Qui vous accueille</span>
                  <InfoTip
                    title="Votre accueil Jour J"
                    description="Présentez-vous 5 à 10 minutes avant l'heure prévue au point de rendez-vous."
                    bullets={[
                      activeCase.tutorName ? `Tuteur·rice : ${activeCase.tutorName}` : "Tuteur·rice communiqué le Jour J",
                      `Contrat : ${activeCase.contractType}`,
                    ]}
                  />
                </div>

                <div className="row" style={{ gap: 14 }}>
                  <div className="welcome-avatar">{welcomerInitials}</div>
                  <div>
                    <strong style={{ fontSize: 18, display: "block", letterSpacing: "-0.02em" }}>
                      {welcome.welcomerName}
                    </strong>
                    <span className="muted small">{welcome.welcomerRole}</span>
                  </div>
                </div>

                <div className="stack-sm">
                  <div className="meal-detail-row">
                    <Clock size={16} style={{ color: "var(--accent)", flexShrink: 0 }} />
                    <span>
                      Arrivée à <strong>{welcome.arrivalTime}</strong> ·{" "}
                      {new Date(`${activeCase.startDate}T12:00:00`).toLocaleDateString("fr-FR", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                      })}
                    </span>
                  </div>
                  <div className="meal-detail-row">
                    <MapPin size={16} style={{ color: "var(--accent)", flexShrink: 0 }} />
                    <span>{welcome.meetingPoint}</span>
                  </div>
                  {activeCase.tutorName && (
                    <div className="meal-detail-row">
                      <UserCheck size={16} style={{ color: "#10b981", flexShrink: 0 }} />
                      <span>
                        Tuteur·rice : <strong>{activeCase.tutorName}</strong>
                      </span>
                    </div>
                  )}
                </div>

                {welcome.welcomeMessage && (
                  <div className="welcome-quote">« {welcome.welcomeMessage} »</div>
                )}
              </div>
              )}

              {/* Apple Wallet-style Meal Pass */}
              {modules.showMealCard && (
              <div className="meal-pass">
                <div className="meal-pass-head">
                  <div className="row" style={{ gap: 10 }}>
                    <UtensilsCrossed size={20} />
                    <div>
                      <strong style={{ fontSize: 16, display: "block" }}>Temps de repas</strong>
                      <span style={{ fontSize: 12.5, opacity: 0.9 }}>Votre pause déjeuner</span>
                    </div>
                  </div>
                  <InfoTip title="Fonctionnement repas" description={welcome.mealNote} />
                </div>

                <div className="meal-pass-body">
                  <div className="meal-detail-row">
                    <Clock size={16} style={{ color: "#d97706", flexShrink: 0 }} />
                    <span>
                      Horaire : <strong>{welcome.mealTime}</strong>
                    </span>
                  </div>
                  <div className="meal-detail-row">
                    <MapPin size={16} style={{ color: "#d97706", flexShrink: 0 }} />
                    <span>{welcome.mealLocation}</span>
                  </div>
                  <div className="meal-detail-row">
                    <Users size={16} style={{ color: "#d97706", flexShrink: 0 }} />
                    <span>
                      Avec : <strong>{welcome.mealCompanions}</strong>
                    </span>
                  </div>
                </div>
              </div>
              )}
            </div>
            )}

            {/* Appointments scheduled by Admin */}
            {modules.showAppointments && (
            <section className="stack-sm">
              <div className="row-between">
                <h2 className="section-title" style={{ margin: 0 }}>
                  Mes rendez-vous ({appointments.length})
                </h2>
                <span className="muted small">Calés par votre cadre</span>
              </div>

              {appointments.length === 0 ? (
                <div className="glass-panel" style={{ padding: 20, textAlign: "center" }}>
                  <span className="muted">Aucun rendez-vous planifié pour le moment.</span>
                </div>
              ) : (
                <div className="cards-grid">
                  {appointments.map((appt) => {
                    const badge = formatDayBadge(appt.date);
                    const isConfirmed = appt.status === "confirmed";
                    const isDone = appt.status === "done";
                    return (
                      <div key={appt.id} className="appt-card">
                        <div className="appt-date-pill">
                          <span>{badge.month}</span>
                          <strong>{badge.day}</strong>
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="compact-card-head" style={{ alignItems: "flex-start" }}>
                            <strong style={{ fontSize: 15, lineHeight: 1.25 }}>{appt.title}</strong>
                            <InfoTip
                              title={appt.title}
                              description={appt.topic || "Rendez-vous d'accompagnement."}
                              bullets={[
                                `Avec : ${appt.withPerson}`,
                                ...(appt.linkedTaskTitle ? [`Retour sur : ${appt.linkedTaskTitle}`] : []),
                              ]}
                            />
                          </div>
                          <div className="muted small mt-1">
                            {appt.time} ({appt.duration}) · {appt.location}
                          </div>
                          <div className="muted small">Avec : {appt.withPerson}</div>

                          <div className="row-wrap mt-2">
                            {appt.status === "scheduled" && (
                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.94 }}
                                className="btn btn-primary btn-sm"
                                style={{ position: "relative" }}
                                onClick={() => handleConfirmAppt(appt)}
                              >
                                <CalendarCheck size={14} /> Confirmer ma présence
                                <CelebrationBurst triggerKey={apptBurstMap[appt.id] || 0} size={46} />
                              </motion.button>
                            )}
                            {isConfirmed && (
                              <span
                                className="badge"
                                style={{ background: "rgba(16,185,129,0.16)", color: "#047857" }}
                              >
                                <CheckCircle2 size={12} /> Confirmé
                              </span>
                            )}
                            {isDone && (
                              <span className="badge badge-soft">✓ Réalisé</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
            )}
          </motion.div>
        )}

        {effectiveTab === "missions" && modules.showMissions && (
          <motion.div
            key="missions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", bounce: 0, duration: 0.26 }}
            className="stack"
          >
            {/* Animated progress bar */}
            <div className="glass-panel" style={{ padding: 16 }}>
              <div className="row-between" style={{ marginBottom: 8 }}>
                <strong style={{ fontSize: 15 }}>
                  {missionsPct === 100
                    ? "Toutes vos missions sont validées ! 🎉"
                    : "Votre progression d'intégration"}
                </strong>
                <strong style={{ color: missionsPct === 100 ? "#10b981" : "var(--accent-strong)" }} className="tabular-nums">
                  {missionsDone}/{missions.length}
                </strong>
              </div>
              <div className="progress-track" style={{ height: 10 }}>
                <motion.div
                  className="progress-fill"
                  animate={{ width: `${missionsPct}%` }}
                  transition={{ type: "spring", bounce: 0.14, duration: 0.55 }}
                  style={{
                    background:
                      missionsPct === 100
                        ? "linear-gradient(90deg,#10b981,#059669)"
                        : "linear-gradient(90deg,#0a84ff,#10b981)",
                  }}
                />
              </div>
            </div>

            {/* Category filter chips */}
            <div className="chip-row scroll-x">
              <button
                type="button"
                className={`chip ${catFilter === "ALL" ? "is-active" : ""}`}
                onClick={() => setCatFilter("ALL")}
              >
                Toutes ({missions.length})
              </button>
              {(Object.keys(NEWCOMER_CATEGORY_META) as NewcomerTaskCategory[]).map((cat) => {
                const count = missions.filter((m) => m.category === cat).length;
                if (!count) return null;
                const meta = NEWCOMER_CATEGORY_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    className={`chip ${catFilter === cat ? "is-active" : ""}`}
                    onClick={() => setCatFilter(cat)}
                  >
                    {meta.emoji} {meta.label} ({count})
                  </button>
                );
              })}
            </div>

            {/* Mission Cards */}
            <div className="stack-sm">
              {filteredMissions.map((mission) => {
                const meta = NEWCOMER_CATEGORY_META[mission.category];
                const isEditing = editingNoteId === mission.id;
                return (
                  <motion.div
                    layout
                    key={mission.id}
                    className={`mission-card ${mission.completed ? "is-done" : ""}`}
                  >
                    <div className="row" style={{ gap: 12, alignItems: "flex-start" }}>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.86 }}
                        animate={mission.completed ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                        transition={{ type: "spring", stiffness: 420, damping: 20 }}
                        className={`mission-check-btn ${mission.completed ? "is-done" : ""}`}
                        onClick={() => handleCheckMission(mission)}
                        aria-label={mission.completed ? "Marquer à faire" : "Valider cette mission"}
                      >
                        {mission.completed && <Check size={16} strokeWidth={3} />}
                        <CelebrationBurst triggerKey={burstMap[mission.id] || 0} size={58} />
                      </motion.button>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="row-wrap" style={{ marginBottom: 4 }}>
                          <span
                            className="badge"
                            style={{ background: `${meta.color}1e`, color: meta.color }}
                          >
                            {meta.emoji} {meta.label}
                          </span>
                          <span className="badge badge-soft">{mission.milestone}</span>
                          {mission.location && (
                            <span className="muted small">{mission.location}</span>
                          )}
                        </div>
                        <strong
                          style={{
                            fontSize: 15,
                            display: "block",
                            textDecoration: mission.completed ? "line-through" : "none",
                            color: mission.completed ? "var(--text-tertiary)" : "var(--text-primary)",
                          }}
                        >
                          {mission.title}
                        </strong>
                        {mission.contactPerson && (
                          <span className="muted small">Interlocuteur : {mission.contactPerson}</span>
                        )}
                      </div>

                      <InfoTip
                        title={mission.title}
                        description={mission.description}
                        bullets={[`Transmise par : ${mission.assignedByName}`, `Échéance : ${mission.dueDate}`]}
                      />
                    </div>

                    {isEditing ? (
                      <div className="stack-sm">
                        <textarea
                          className="textarea"
                          style={{ minHeight: 58 }}
                          placeholder="Une question ou un retour pour le cadre ?"
                          value={noteDraft}
                          onChange={(e) => setNoteDraft(e.target.value)}
                        />
                        <div className="row" style={{ justifyContent: "flex-end" }}>
                          <button type="button" className="btn btn-glass btn-sm" onClick={() => setEditingNoteId(null)}>
                            Annuler
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              void onToggleNewcomerTask(activeCase.id, mission.id, {
                                newcomerNote: noteDraft.trim(),
                              });
                              setEditingNoteId(null);
                            }}
                          >
                            Envoyer
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="row-between">
                        <span className="muted small" style={{ fontStyle: mission.newcomerNote ? "normal" : "italic" }}>
                          {mission.newcomerNote ? `Mon retour : ${mission.newcomerNote}` : ""}
                        </span>
                        <button
                          type="button"
                          className="small row"
                          style={{ color: "var(--accent)", fontWeight: 600, gap: 4 }}
                          onClick={() => {
                            setEditingNoteId(mission.id);
                            setNoteDraft(mission.newcomerNote || "");
                          }}
                        >
                          <MessageSquare size={13} />
                          {mission.newcomerNote ? "Modifier" : "Poser une question"}
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {effectiveTab === "equipes" && modules.showTeamPrep && (
          <motion.div
            key="equipes"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", bounce: 0, duration: 0.26 }}
            className="stack"
          >
            <div className="glass-panel" style={{ padding: 16 }}>
              <div className="compact-card-head" style={{ marginBottom: 8 }}>
                <strong style={{ fontSize: 15.5 }}>Ce que la MAS prépare pour vous</strong>
                <InfoTip
                  title="Suivi en temps réel"
                  description="Les équipes RH, DSI, Logistique, Admin, Qualité et votre cadre cochent chaque préparatif au fur et à mesure (badge, PC, casier, tenues, accès logiciels)."
                />
              </div>
              <div className="row-between small muted" style={{ marginBottom: 6 }}>
                <span>Avancement global des équipes</span>
                <strong style={{ color: "var(--accent-strong)" }} className="tabular-nums">
                  {teamDone}/{teamTasks.length} ({teamPct}%)
                </strong>
              </div>
              <div className="progress-track" style={{ height: 10 }}>
                <motion.div
                  className="progress-fill"
                  animate={{ width: `${teamPct}%` }}
                  transition={{ type: "spring", bounce: 0, duration: 0.55 }}
                />
              </div>
            </div>

            <div className="cards-grid">
              {STAKEHOLDERS.map((st) => {
                const items = teamTasks.filter((t) => t.stakeholder === st.key);
                if (!items.length) return null;
                const done = items.filter((t) => t.status === "done").length;
                const pct = Math.round((done / items.length) * 100);
                return (
                  <div key={st.key} className="team-prep-card">
                    <div className="row-between">
                      <strong style={{ fontSize: 15, color: st.color }}>{st.label}</strong>
                      <span
                        className="badge"
                        style={{
                          background: pct === 100 ? "rgba(16,185,129,0.16)" : `${st.color}1c`,
                          color: pct === 100 ? "#047857" : st.color,
                        }}
                      >
                        {pct === 100 ? "✓ Prêt" : `${done}/${items.length}`}
                      </span>
                    </div>
                    <div className="progress-track">
                      <motion.div
                        className="progress-fill"
                        animate={{ width: `${pct}%` }}
                        transition={{ type: "spring", bounce: 0, duration: 0.5 }}
                        style={{ background: pct === 100 ? "#10b981" : st.color }}
                      />
                    </div>
                    <div className="stack-sm">
                      {items.map((t) => (
                        <div
                          key={t.id}
                          className="row-between small"
                          style={{
                            padding: "6px 10px",
                            borderRadius: 11,
                            background: "var(--glass-chip)",
                          }}
                        >
                          <span style={{ color: t.status === "done" ? "var(--text-tertiary)" : "var(--text-primary)" }}>
                            {t.title}
                          </span>
                          <span
                            style={{
                              fontWeight: 650,
                              flexShrink: 0,
                              marginLeft: 8,
                              color:
                                t.status === "done"
                                  ? "#059669"
                                  : t.status === "in_progress"
                                    ? "#0a84ff"
                                    : t.status === "blocked"
                                      ? "#d97706"
                                      : "var(--text-tertiary)",
                            }}
                          >
                            {t.status === "done"
                              ? "Prêt ✓"
                              : t.status === "in_progress"
                                ? "En cours"
                                : t.status === "blocked"
                                  ? "En attente"
                                  : "À venir"}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {effectiveTab === "quiz" && modules.showQuizzes && (
          <motion.div
            key="quiz"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", bounce: 0, duration: 0.26 }}
          >
            <MasQuizRunner
              quizzes={activeQuizzes}
              quizScores={quizScores}
              onSaveScore={onSaveQuizScore}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

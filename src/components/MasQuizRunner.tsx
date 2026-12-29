import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Award, Check, RotateCcw, X } from "lucide-react";
import { MAS_QUIZZES } from "../data/masQuizzes";
import { CelebrationBurst, triggerHaptic } from "./CelebrationBurst";
import { ProgressRing } from "./ProgressRing";
import type { MasQuiz, QuizResultMap } from "../types/models";

interface MasQuizRunnerProps {
  quizzes?: MasQuiz[];
  quizScores: QuizResultMap;
  onSaveScore: (quizId: string, score: number, total: number) => void;
}

export function MasQuizRunner({ quizzes, quizScores, onSaveScore }: MasQuizRunnerProps) {
  const quizList = quizzes ?? MAS_QUIZZES;
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);

  const activeQuiz: MasQuiz | null = quizList.find((q) => q.id === activeQuizId) || null;

  const startQuiz = (quizId: string) => {
    setActiveQuizId(quizId);
    setQuestionIdx(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
  };

  const handleSelectOption = (idx: number) => {
    if (!activeQuiz || selectedOption !== null) return;
    setSelectedOption(idx);
    const q = activeQuiz.questions[questionIdx];
    const isCorrect = idx === q.correctIndex;
    if (isCorrect) {
      setScore((s) => s + 1);
      setBurstKey((k) => k + 1);
      triggerHaptic([12, 30, 18]);
    } else {
      setShakeKey((k) => k + 1);
      triggerHaptic(35);
    }
  };

  const handleNext = () => {
    if (!activeQuiz) return;
    if (questionIdx + 1 < activeQuiz.questions.length) {
      setQuestionIdx((i) => i + 1);
      setSelectedOption(null);
    } else {
      onSaveScore(activeQuiz.id, score, activeQuiz.questions.length);
      setFinished(true);
      setBurstKey((k) => k + 1);
      triggerHaptic([15, 40, 20]);
    }
  };

  const completedQuizzes = quizList.filter((q) => quizScores[q.id]?.bestPct >= 75).length;

  if (!activeQuiz) {
    if (quizList.length === 0) {
      return (
        <div className="glass-panel" style={{ padding: 24, textAlign: "center" }}>
          <Award size={28} style={{ color: "var(--text-tertiary)", marginBottom: 8 }} />
          <strong style={{ display: "block", fontSize: 15.5 }}>Aucun quiz actif pour le moment</strong>
          <span className="muted small">
            Votre cadre pourra activer des quiz personnalisés depuis votre dossier d'accueil.
          </span>
        </div>
      );
    }

    return (
      <div className="stack">
        <div className="glass-panel row-between" style={{ padding: 16, flexWrap: "wrap", gap: 12 }}>
          <div className="row" style={{ gap: 12 }}>
            <div
              className="icon-tile"
              style={{ background: "linear-gradient(135deg,#f59e0b,#ec4899)" }}
            >
              <Award size={20} />
            </div>
            <div>
              <strong style={{ fontSize: 15.5, display: "block" }}>
                Quiz découverte MAS
              </strong>
              <span className="muted small">
                {completedQuizzes} / {quizList.length} quiz réussis (≥ 75 %)
              </span>
            </div>
          </div>
          <span className="badge badge-soft">{quizList.length} mini-quiz · 1 min chacun</span>
        </div>

        <div className="cards-grid">
          {quizList.map((quiz) => {
            const res = quizScores[quiz.id];
            const bestPct = res?.bestPct ?? 0;
            const passed = bestPct >= 75;

            return (
              <motion.button
                key={quiz.id}
                type="button"
                className="glass-panel quiz-card pressable"
                whileTap={{ scale: 0.975 }}
                onClick={() => startQuiz(quiz.id)}
              >
                <div className="row-between" style={{ width: "100%" }}>
                  <span style={{ fontSize: 28, lineHeight: 1 }}>{quiz.emoji}</span>
                  {res ? (
                    <span
                      className="badge"
                      style={{
                        background: passed ? "rgba(16,185,129,0.16)" : `${quiz.accent}1f`,
                        color: passed ? "#047857" : quiz.accent,
                      }}
                    >
                      {passed ? "✓ " : ""}Record : {bestPct}%
                    </span>
                  ) : (
                    <span className="badge badge-soft">{quiz.questions.length} questions</span>
                  )}
                </div>

                <div style={{ textAlign: "left" }}>
                  <strong style={{ fontSize: 16, display: "block" }}>{quiz.title}</strong>
                  <span className="muted small">{quiz.description}</span>
                </div>

                <div style={{ width: "100%", marginTop: "auto" }}>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${bestPct}%`,
                        background: passed ? "#10b981" : quiz.accent,
                      }}
                    />
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  const total = activeQuiz.questions.length;
  const pct = Math.round((score / total) * 100);
  const currentQ = activeQuiz.questions[questionIdx];
  const isCorrect = selectedOption === currentQ?.correctIndex;

  return (
    <div className="glass-strong quiz-stage">
      {/* Header */}
      <div className="row-between" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className="btn btn-glass btn-sm"
          onClick={() => setActiveQuizId(null)}
        >
          <ArrowLeft size={15} /> Quiz
        </button>
        <span className="badge badge-soft">
          {activeQuiz.emoji} {activeQuiz.shortTitle} · {finished ? "Terminé" : `${questionIdx + 1}/${total}`}
        </span>
      </div>

      {/* Linear Progress */}
      <div className="progress-track" style={{ marginBottom: 18 }}>
        <motion.div
          className="progress-fill"
          animate={{ width: `${finished ? 100 : ((questionIdx + (selectedOption !== null ? 1 : 0)) / total) * 100}%` }}
          transition={{ type: "spring", bounce: 0, duration: 0.35 }}
          style={{ background: activeQuiz.accent }}
        />
      </div>

      <AnimatePresence mode="wait">
        {finished ? (
          <motion.div
            key="summary"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ type: "spring", bounce: 0.16, duration: 0.42 }}
            style={{ textAlign: "center", padding: "12px 0", position: "relative" }}
          >
            <div style={{ display: "inline-grid", placeItems: "center", position: "relative" }}>
              <ProgressRing
                value={pct}
                size={122}
                strokeWidth={10}
                color={pct >= 75 ? "#10b981" : activeQuiz.accent}
                label={`${score}/${total}`}
              />
              <CelebrationBurst triggerKey={burstKey} size={86} />
            </div>

            <h3 style={{ margin: "16px 0 6px", fontSize: 22, letterSpacing: "-0.025em" }}>
              {pct === 100
                ? "Score parfait !"
                : pct >= 75
                  ? "Bravo, repères validés !"
                  : "Bon début, réessayez !"}
            </h3>
            <p className="muted" style={{ margin: "0 0 20px" }}>
              Vous avez trouvé {score} bonne{score > 1 ? "s" : ""} réponse{score > 1 ? "s" : ""} sur {total}.
            </p>

            <div className="row-wrap" style={{ justifyContent: "center" }}>
              <button type="button" className="btn btn-glass" onClick={() => startQuiz(activeQuiz.id)}>
                <RotateCcw size={16} /> Rejouer
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setActiveQuizId(null)}>
                Autres quiz
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={currentQ.id}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ type: "spring", bounce: 0, duration: 0.3 }}
            className="stack"
          >
            <h3 style={{ margin: 0, fontSize: 19, lineHeight: 1.3, letterSpacing: "-0.02em" }}>
              {currentQ.question}
            </h3>

            <div className="stack-sm">
              {currentQ.options.map((opt, idx) => {
                const chosen = selectedOption === idx;
                const right = idx === currentQ.correctIndex;
                let stateClass = "";
                if (selectedOption !== null) {
                  if (right) stateClass = "is-correct";
                  else if (chosen && !right) stateClass = "is-wrong";
                  else stateClass = "is-muted";
                }

                return (
                  <motion.button
                    key={`${currentQ.id}-${idx}-${chosen && !right ? shakeKey : 0}`}
                    type="button"
                    disabled={selectedOption !== null}
                    className={`quiz-option pressable ${stateClass}`}
                    animate={chosen && !right ? { x: [0, -7, 7, -5, 5, 0] } : undefined}
                    transition={{ duration: 0.36 }}
                    onClick={() => handleSelectOption(idx)}
                  >
                    <span className="quiz-option-index">
                      {selectedOption !== null && right ? (
                        <Check size={14} strokeWidth={3} />
                      ) : selectedOption !== null && chosen && !right ? (
                        <X size={14} strokeWidth={3} />
                      ) : (
                        String.fromCharCode(65 + idx)
                      )}
                    </span>
                    <span style={{ flex: 1, textAlign: "left" }}>{opt}</span>
                    {chosen && right && <CelebrationBurst triggerKey={burstKey} size={50} />}
                  </motion.button>
                );
              })}
            </div>

            <AnimatePresence>
              {selectedOption !== null && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", bounce: 0, duration: 0.25 }}
                  className={`quiz-feedback ${isCorrect ? "is-correct" : "is-wrong"}`}
                >
                  <strong style={{ display: "block", marginBottom: 3 }}>
                    {isCorrect ? "Exact !" : "À retenir :"}
                  </strong>
                  <span className="small">{currentQ.explanation}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {selectedOption !== null && (
              <motion.button
                type="button"
                className="btn btn-primary"
                style={{ alignSelf: "flex-end" }}
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", bounce: 0.2, duration: 0.28 }}
                onClick={handleNext}
              >
                {questionIdx + 1 < total ? "Question suivante" : "Voir mon score"}
                <ArrowRight size={16} />
              </motion.button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

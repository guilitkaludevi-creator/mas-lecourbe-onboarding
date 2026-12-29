import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy, KeyRound, Mail, RefreshCw, Sparkles } from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { JOB_ROLES } from "../data/roles";
import { MAS_QUIZZES } from "../data/masQuizzes";
import {
  STAKEHOLDER_MAP,
  buildDefaultCaseQuizzes,
  buildDefaultWelcomeInfo,
  buildTasksForArrival,
} from "../data/onboardingTemplates";
import { buildWelcomeEmailDraft, generateTempPassword } from "../services/authService";
import type { ContractType, MasUnit, StakeholderKey } from "../types/models";
import type { CreateCaseInput } from "../services/firestoreService";

export interface CreateCaseOptions {
  createAccount?: boolean;
  tempPassword?: string;
}

export interface CreateCaseResult {
  caseId: string;
  provisioned?: {
    email: string;
    password: string;
  };
}

interface NewArrivalSheetProps {
  open: boolean;
  defaultRoleId?: string;
  isLiveSync: boolean;
  onClose: () => void;
  onSubmit: (input: CreateCaseInput, options?: CreateCaseOptions) => Promise<CreateCaseResult>;
}

const UNITS: MasUnit[] = [
  "MAS Unité 1",
  "MAS Unité 2",
  "MAS Unité 3",
  "Accueil de Jour",
  "MDRA (Répit)",
  "ATA (Appartements)",
  "Transversal / Direction",
];

const CONTRACTS: ContractType[] = ["CDI", "CDD", "Alternant", "Stagiaire", "Vacataire"];

function defaultStartDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().slice(0, 10);
}

export function NewArrivalSheet({
  open,
  defaultRoleId,
  isLiveSync,
  onClose,
  onSubmit,
}: NewArrivalSheetProps) {
  const [fullName, setFullName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [jobRoleId, setJobRoleId] = useState(defaultRoleId || "as-aes-amp");
  const [unit, setUnit] = useState<MasUnit>("MAS Unité 1");
  const [contractType, setContractType] = useState<ContractType>("CDI");
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [tutorName, setTutorName] = useState("");
  const [managerName, setManagerName] = useState("");
  const [arrivalTime, setArrivalTime] = useState("08h45");
  const [meetingPoint, setMeetingPoint] = useState("Hall RDC — Bureau Assistante de direction (010)");
  const [mealTime, setMealTime] = useState("12h15 – 13h00");
  const [mealLocation, setMealLocation] = useState("Salle de pause équipe — 4e étage (403)");
  const [mealCompanions, setMealCompanions] = useState("");
  const [welcomeMessage, setWelcomeMessage] = useState("");
  const [notes, setNotes] = useState("");

  // Provisioning & Quiz selection
  const [createAccount, setCreateAccount] = useState(true);
  const [tempPassword, setTempPassword] = useState(() => generateTempPassword());
  const [selectedQuizIds, setSelectedQuizIds] = useState<string[]>(() =>
    MAS_QUIZZES.map((q) => q.id)
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Handoff state shown right after creation
  const [handoff, setHandoff] = useState<{
    fullName: string;
    email: string;
    password?: string;
    startDate: string;
    arrivalTime: string;
    meetingPoint: string;
    isDemo: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (defaultRoleId) setJobRoleId(defaultRoleId);
    if (open) {
      setError(null);
      setHandoff(null);
      setCopied(false);
      setTempPassword(generateTempPassword());
    }
  }, [defaultRoleId, open]);

  const previewTasks = buildTasksForArrival(jobRoleId, contractType, startDate);
  const byStakeholder = previewTasks.reduce(
    (acc, t) => {
      acc[t.stakeholder] = (acc[t.stakeholder] || 0) + 1;
      return acc;
    },
    {} as Partial<Record<StakeholderKey, number>>
  );

  const toggleQuizId = (quizId: string) => {
    setSelectedQuizIds((prev) =>
      prev.includes(quizId) ? prev.filter((id) => id !== quizId) : [...prev, quizId]
    );
  };

  const resetForm = () => {
    setFullName("");
    setCandidateEmail("");
    setTutorName("");
    setMealCompanions("");
    setWelcomeMessage("");
    setNotes("");
    setSelectedQuizIds(MAS_QUIZZES.map((q) => q.id));
    setTempPassword(generateTempPassword());
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    setError(null);
    const cleanEmail = candidateEmail.trim().toLowerCase();
    if (createAccount && cleanEmail && tempPassword.trim().length < 6) {
      setError("Le mot de passe temporaire doit contenir au moins 6 caractères.");
      return;
    }

    const role = JOB_ROLES.find((r) => r.id === jobRoleId);
    const baseWelcome = buildDefaultWelcomeInfo(
      managerName.trim() || "Encadrement MAS",
      tutorName.trim() || "Référent·e d'équipe",
      unit
    );
    const resolvedWelcome = {
      ...baseWelcome,
      arrivalTime: arrivalTime.trim() || baseWelcome.arrivalTime,
      meetingPoint: meetingPoint.trim() || baseWelcome.meetingPoint,
      mealTime: mealTime.trim() || baseWelcome.mealTime,
      mealLocation: mealLocation.trim() || baseWelcome.mealLocation,
      mealCompanions: mealCompanions.trim() || baseWelcome.mealCompanions,
      welcomeMessage: welcomeMessage.trim() || baseWelcome.welcomeMessage,
    };

    setSubmitting(true);
    try {
      const result = await onSubmit(
        {
          fullName: fullName.trim(),
          candidateEmail: cleanEmail,
          jobRoleId,
          jobRoleTitle: role?.title || jobRoleId,
          unit,
          contractType,
          startDate,
          tutorName: tutorName.trim(),
          managerName: managerName.trim(),
          welcomeInfo: resolvedWelcome,
          quizzes: buildDefaultCaseQuizzes(selectedQuizIds),
          notes: notes.trim(),
        },
        {
          createAccount: Boolean(createAccount && cleanEmail),
          tempPassword: tempPassword.trim(),
        }
      );

      if (result.provisioned || cleanEmail) {
        setHandoff({
          fullName: fullName.trim(),
          email: result.provisioned?.email || cleanEmail,
          password: result.provisioned?.password,
          startDate,
          arrivalTime: resolvedWelcome.arrivalTime,
          meetingPoint: resolvedWelcome.meetingPoint,
          isDemo: !isLiveSync,
        });
        resetForm();
      } else {
        resetForm();
        onClose();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur lors de la création du dossier.");
    } finally {
      setSubmitting(false);
    }
  };

  if (handoff) {
    const draft = buildWelcomeEmailDraft({
      fullName: handoff.fullName,
      email: handoff.email,
      password: handoff.password,
      startDate: handoff.startDate,
      arrivalTime: handoff.arrivalTime,
      meetingPoint: handoff.meetingPoint,
    });

    const handleCopy = () => {
      void navigator.clipboard?.writeText(draft.body).then(() => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      });
    };

    return (
      <GlassSheet
        open={open}
        onClose={() => {
          setHandoff(null);
          onClose();
        }}
        title="Espace accueilli prêt !"
        eyebrow="Identifiants à transmettre"
      >
        <div className="stack">
          <div className="credentials-box">
            <div className="row" style={{ gap: 8 }}>
              <KeyRound size={18} style={{ color: "#059669" }} />
              <strong style={{ fontSize: 15 }}>
                {handoff.isDemo
                  ? "Aperçu local (connectez-vous en Admin pour créer le vrai compte Firebase)"
                  : "Compte créé et relié à son espace Mon Parcours"}
              </strong>
            </div>

            <div className="field">
              <label>Identifiant (email)</label>
              <div className="credentials-row">
                <span>{handoff.email}</span>
              </div>
            </div>

            {handoff.password && (
              <div className="field">
                <label>Mot de passe temporaire (affiché une seule fois)</label>
                <div className="credentials-row">
                  <span>{handoff.password}</span>
                </div>
              </div>
            )}

            <span className="muted small">
              Pour des raisons de sécurité, ce mot de passe n'est jamais enregistré en clair dans la
              base de données. Envoyez-le maintenant par mail.
            </span>

            <div className="row-wrap">
              <a href={draft.mailtoUrl} className="btn btn-primary btn-sm">
                <Mail size={15} /> Envoyer par mail
              </a>
              <button type="button" className="btn btn-glass btn-sm" onClick={handleCopy}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? "Message copié !" : "Copier le message"}
              </button>
            </div>
          </div>

          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setHandoff(null);
                onClose();
              }}
            >
              Ouvrir le dossier
            </button>
          </div>
        </div>
      </GlassSheet>
    );
  }

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Nouvelle arrivée à suivre"
      eyebrow="Suivi Cadre & Espace Accueilli"
    >
      <form className="stack" onSubmit={handleSubmit}>
        <div className="form-grid cols-2">
          <div className="field">
            <label htmlFor="arr-name">Nom et prénom (ou initiale)</label>
            <input
              id="arr-name"
              className="input"
              placeholder="Ex : Camille M."
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="arr-email">Email de l'accueilli (identifiant)</label>
            <input
              id="arr-email"
              type="email"
              className="input"
              autoCapitalize="none"
              placeholder="camille.m@fondation-sjd.fr"
              value={candidateEmail}
              onChange={(e) => setCandidateEmail(e.target.value)}
            />
          </div>
        </div>

        {/* Credentials provisioning */}
        <div className="glass-panel stack-sm" style={{ padding: 14 }}>
          <div className="row-between">
            <div className="row" style={{ gap: 8 }}>
              <KeyRound size={16} style={{ color: "var(--accent)" }} />
              <strong style={{ fontSize: 14 }}>Accès ID + Mot de passe</strong>
            </div>
            <button
              type="button"
              className={`ios-switch ${createAccount ? "is-on" : ""}`}
              role="switch"
              aria-checked={createAccount}
              aria-label="Créer automatiquement les identifiants"
              onClick={() => setCreateAccount((v) => !v)}
            >
              <span className="ios-switch-thumb" />
            </button>
          </div>
          <span className="muted small">
            {createAccount
              ? "Un compte « Nouvel arrivant » sera créé sans vous déconnecter, avec un mail prêt à envoyer."
              : "Vous pourrez créer ou renvoyer ses identifiants plus tard depuis l'onglet Accès du dossier."}
          </span>
          {createAccount && (
            <div className="field">
              <label htmlFor="arr-pwd">Mot de passe temporaire (modifiable)</label>
              <div className="row" style={{ gap: 8 }}>
                <input
                  id="arr-pwd"
                  className="input"
                  style={{ fontFamily: "var(--font-mono)" }}
                  value={tempPassword}
                  onChange={(e) => setTempPassword(e.target.value)}
                  placeholder="Minimum 6 caractères"
                />
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Générer un nouveau mot de passe"
                  onClick={() => setTempPassword(generateTempPassword())}
                >
                  <RefreshCw size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="form-grid cols-2">
          <div className="field">
            <label htmlFor="arr-role">Poste</label>
            <select
              id="arr-role"
              className="select"
              value={jobRoleId}
              onChange={(e) => setJobRoleId(e.target.value)}
            >
              {JOB_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="arr-contract">Type de contrat</label>
            <select
              id="arr-contract"
              className="select"
              value={contractType}
              onChange={(e) => setContractType(e.target.value as ContractType)}
            >
              {CONTRACTS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-grid cols-2">
          <div className="field">
            <label htmlFor="arr-unit">Unité / Service</label>
            <select
              id="arr-unit"
              className="select"
              value={unit}
              onChange={(e) => setUnit(e.target.value as MasUnit)}
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="arr-date">Date d'arrivée (J0)</label>
            <input
              id="arr-date"
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-grid cols-2">
          <div className="field">
            <label htmlFor="arr-mgr">Qui l'accueille (cadre)</label>
            <input
              id="arr-mgr"
              className="input"
              placeholder="Ex : Cheffe de service MAS"
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="arr-tutor">Tuteur·rice / Référent·e</label>
            <input
              id="arr-tutor"
              className="input"
              placeholder="Ex : IDE référent U1"
              value={tutorName}
              onChange={(e) => setTutorName(e.target.value)}
            />
          </div>
        </div>

        {/* Welcome & Meal Info */}
        <div className="glass-panel stack-sm" style={{ padding: 14 }}>
          <strong style={{ fontSize: 14 }}>Accueil Jour J &amp; Repas (visible par l'accueilli)</strong>
          <div className="form-grid cols-2">
            <div className="field">
              <label htmlFor="arr-time">Heure d'arrivée</label>
              <input id="arr-time" className="input" value={arrivalTime} onChange={(e) => setArrivalTime(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="arr-point">Point de RDV</label>
              <input id="arr-point" className="input" value={meetingPoint} onChange={(e) => setMeetingPoint(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="arr-meal-time">Horaire repas</label>
              <input id="arr-meal-time" className="input" value={mealTime} onChange={(e) => setMealTime(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="arr-meal-loc">Lieu repas</label>
              <input id="arr-meal-loc" className="input" value={mealLocation} onChange={(e) => setMealLocation(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="arr-meal-with">Avec qui il/elle mange</label>
            <input
              id="arr-meal-with"
              className="input"
              placeholder="Ex : Tuteur·rice & équipe U1"
              value={mealCompanions}
              onChange={(e) => setMealCompanions(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="arr-msg">Mot de bienvenue personnalisé</label>
            <textarea
              id="arr-msg"
              className="textarea"
              style={{ minHeight: 58 }}
              placeholder="Ex : Bienvenue dans l'équipe ! Nous avons hâte de vous accueillir."
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
            />
          </div>
        </div>

        {/* Modular Quizzes selection */}
        <div className="glass-panel stack-sm" style={{ padding: 14 }}>
          <strong style={{ fontSize: 14 }}>Quiz inclus dans son espace (modifiables ensuite)</strong>
          <div className="row-wrap">
            {MAS_QUIZZES.map((quiz) => {
              const active = selectedQuizIds.includes(quiz.id);
              return (
                <button
                  key={quiz.id}
                  type="button"
                  className={`chip ${active ? "is-active" : ""}`}
                  onClick={() => toggleQuizId(quiz.id)}
                >
                  {quiz.emoji} {quiz.shortTitle}
                </button>
              );
            })}
          </div>
        </div>

        <div className="field">
          <label htmlFor="arr-notes">Notes internes (cadre uniquement)</label>
          <textarea
            id="arr-notes"
            className="textarea"
            style={{ minHeight: 58 }}
            placeholder="Ex : Taille tunique M, doublure J1–J3."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <div className="glass-panel" style={{ padding: 14 }}>
          <div className="row" style={{ gap: 8, marginBottom: 8 }}>
            <Sparkles size={16} style={{ color: "var(--accent)" }} />
            <strong style={{ fontSize: 13.5 }}>
              {previewTasks.length} tâches équipes + missions accueilli + 2 RDV + {selectedQuizIds.length} quiz
            </strong>
          </div>
          <div className="row-wrap">
            {(Object.keys(byStakeholder) as StakeholderKey[]).map((key) => {
              const meta = STAKEHOLDER_MAP[key];
              return (
                <span
                  key={key}
                  className="badge"
                  style={{
                    background: `${meta.color}1e`,
                    color: meta.color,
                    border: `1px solid ${meta.color}36`,
                  }}
                >
                  {meta.shortLabel} : {byStakeholder[key]}
                </span>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            className="small"
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              background: "rgba(220,38,38,0.12)",
              color: "#dc2626",
              fontWeight: 600,
            }}
          >
            {error}
          </div>
        )}

        <div className="row" style={{ justifyContent: "flex-end", gap: 10 }}>
          <button type="button" className="btn btn-glass" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting || !fullName.trim()}>
            {submitting ? "Création…" : "Créer l'espace"}
          </button>
        </div>
      </form>
    </GlassSheet>
  );
}

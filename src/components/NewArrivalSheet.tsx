import { useEffect, useState, type FormEvent } from "react";
import { Sparkles } from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { JOB_ROLES } from "../data/roles";
import {
  STAKEHOLDER_MAP,
  buildDefaultWelcomeInfo,
  buildTasksForArrival,
} from "../data/onboardingTemplates";
import type { ContractType, MasUnit, StakeholderKey } from "../types/models";
import type { CreateCaseInput } from "../services/firestoreService";

interface NewArrivalSheetProps {
  open: boolean;
  defaultRoleId?: string;
  onClose: () => void;
  onSubmit: (input: CreateCaseInput) => Promise<void>;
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
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (defaultRoleId) setJobRoleId(defaultRoleId);
  }, [defaultRoleId, open]);

  const previewTasks = buildTasksForArrival(jobRoleId, contractType, startDate);
  const byStakeholder = previewTasks.reduce(
    (acc, t) => {
      acc[t.stakeholder] = (acc[t.stakeholder] || 0) + 1;
      return acc;
    },
    {} as Partial<Record<StakeholderKey, number>>
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const role = JOB_ROLES.find((r) => r.id === jobRoleId);
    const baseWelcome = buildDefaultWelcomeInfo(
      managerName.trim() || "Encadrement MAS",
      tutorName.trim() || "Référent·e d'équipe",
      unit
    );
    setSubmitting(true);
    try {
      await onSubmit({
        fullName: fullName.trim(),
        candidateEmail: candidateEmail.trim().toLowerCase(),
        jobRoleId,
        jobRoleTitle: role?.title || jobRoleId,
        unit,
        contractType,
        startDate,
        tutorName: tutorName.trim(),
        managerName: managerName.trim(),
        welcomeInfo: {
          ...baseWelcome,
          arrivalTime: arrivalTime.trim() || baseWelcome.arrivalTime,
          meetingPoint: meetingPoint.trim() || baseWelcome.meetingPoint,
          mealTime: mealTime.trim() || baseWelcome.mealTime,
          mealLocation: mealLocation.trim() || baseWelcome.mealLocation,
          mealCompanions: mealCompanions.trim() || baseWelcome.mealCompanions,
          welcomeMessage: welcomeMessage.trim() || baseWelcome.welcomeMessage,
        },
        notes: notes.trim(),
      });
      setFullName("");
      setCandidateEmail("");
      setTutorName("");
      setMealCompanions("");
      setWelcomeMessage("");
      setNotes("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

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
            <label htmlFor="arr-email">Email de l'accueilli (accès Mon Parcours)</label>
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
              {previewTasks.length} tâches équipes + missions accueilli + 2 RDV générés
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

        <div className="row" style={{ justifyContent: "flex-end", gap: 10 }}>
          <button type="button" className="btn btn-glass" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting || !fullName.trim()}>
            {submitting ? "Création…" : "Créer le dossier"}
          </button>
        </div>
      </form>
    </GlassSheet>
  );
}

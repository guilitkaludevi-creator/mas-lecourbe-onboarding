import { useEffect, useState, type FormEvent } from "react";
import { Sparkles } from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { JOB_ROLES } from "../data/roles";
import { STAKEHOLDER_MAP, buildTasksForArrival } from "../data/onboardingTemplates";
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
  const [jobRoleId, setJobRoleId] = useState(defaultRoleId || "as-aes-amp");
  const [unit, setUnit] = useState<MasUnit>("MAS Unité 1");
  const [contractType, setContractType] = useState<ContractType>("CDI");
  const [startDate, setStartDate] = useState(defaultStartDate);
  const [tutorName, setTutorName] = useState("");
  const [managerName, setManagerName] = useState("");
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
    setSubmitting(true);
    try {
      await onSubmit({
        fullName: fullName.trim(),
        jobRoleId,
        jobRoleTitle: role?.title || jobRoleId,
        unit,
        contractType,
        startDate,
        tutorName: tutorName.trim(),
        managerName: managerName.trim(),
        notes: notes.trim(),
      });
      setFullName("");
      setTutorName("");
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
      eyebrow="Suivi Cadre & Intervenants"
    >
      <form className="stack" onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="arr-name">Nom et prénom (ou initiale pour confidentialité)</label>
          <input
            id="arr-name"
            className="input"
            placeholder="Ex : Camille M."
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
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
            <label htmlFor="arr-unit">Unité / Service d'affectation</label>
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
            <label htmlFor="arr-tutor">Tuteur·rice / Référent·e</label>
            <input
              id="arr-tutor"
              className="input"
              placeholder="Ex : IDE référent U1"
              value={tutorName}
              onChange={(e) => setTutorName(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="arr-mgr">Cadre recruteur</label>
            <input
              id="arr-mgr"
              className="input"
              placeholder="Ex : Cheffe de service MAS"
              value={managerName}
              onChange={(e) => setManagerName(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="arr-notes">Précisions utiles (taille tenue, doublure, horaires…)</label>
          <textarea
            id="arr-notes"
            className="textarea"
            placeholder="Ex : Taille tunique M, doublure J1–J3 en horaire 7h–18h."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {/* Live preview of auto-generated tasks */}
        <div className="glass-panel" style={{ padding: 14 }}>
          <div className="row" style={{ gap: 8, marginBottom: 8 }}>
            <Sparkles size={16} style={{ color: "var(--accent)" }} />
            <strong style={{ fontSize: 14 }}>
              {previewTasks.length} tâches générées automatiquement (J-15 → J+60)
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
            {submitting ? "Création…" : "Créer le dossier de suivi"}
          </button>
        </div>
      </form>
    </GlassSheet>
  );
}

import { useState, type FormEvent } from "react";
import { FileUp, Link as LinkIcon, StickyNote } from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import { DOC_CATEGORIES } from "../data/defaultDocuments";
import { JOB_ROLES } from "../data/roles";
import type { DocCategory, DocKind } from "../types/models";
import type { CreateDocumentInput } from "../services/firestoreService";

interface AddDocumentSheetProps {
  open: boolean;
  onClose: () => void;
  creatorName: string;
  onSubmit: (input: CreateDocumentInput, fileDataUrl?: string) => Promise<void>;
}

const MAX_FILE_BYTES = 650 * 1024; // 650 KB binary -> fits comfortably inside Firestore 1 MB limit as base64

const ALLOWED_MIMES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export function AddDocumentSheet({ open, onClose, creatorName, onSubmit }: AddDocumentSheetProps) {
  const [kind, setKind] = useState<DocKind>("file");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DocCategory>("Livret d'accueil");
  const [summary, setSummary] = useState("");
  const [pinned, setPinned] = useState(false);
  const [targetRoleIds, setTargetRoleIds] = useState<string[]>([]);
  const [externalUrl, setExternalUrl] = useState("");
  const [bodyText, setBodyText] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileMimeType, setFileMimeType] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [fileDataUrl, setFileDataUrl] = useState<string | undefined>(undefined);
  const [fileError, setFileError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setTitle("");
    setSummary("");
    setPinned(false);
    setTargetRoleIds([]);
    setExternalUrl("");
    setBodyText("");
    setFileName("");
    setFileMimeType("");
    setFileSize(0);
    setFileDataUrl(undefined);
    setFileError("");
  };

  const handleFileChange = (file: File | null) => {
    setFileError("");
    if (!file) {
      setFileName("");
      setFileMimeType("");
      setFileSize(0);
      setFileDataUrl(undefined);
      return;
    }
    if (!ALLOWED_MIMES.has(file.type)) {
      setFileError("Formats acceptés : PDF, PNG, JPEG, WebP, DOCX ou TXT.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError("Fichier trop volumineux (max 650 Ko pour stockage direct). Utilisez un lien Drive/Ageval pour les gros PDF.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFileDataUrl(reader.result);
        setFileName(file.name);
        setFileMimeType(file.type);
        setFileSize(file.size);
        if (!title.trim()) {
          setTitle(file.name.replace(/\.[^.]+$/, ""));
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleRole = (roleId: string) => {
    setTargetRoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (kind === "file" && !fileDataUrl) {
      setFileError("Veuillez sélectionner un fichier ou basculer sur Lien / Fiche.");
      return;
    }
    if (kind === "link" && !/^https?:\/\//i.test(externalUrl.trim())) {
      setFileError("Le lien doit commencer par https:// ou http://");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(
        {
          title: title.trim(),
          category,
          kind,
          summary: summary.trim(),
          targetRoleIds,
          pinned,
          externalUrl: kind === "link" ? externalUrl.trim() : "",
          bodyText: kind === "note" ? bodyText : "",
          fileName: kind === "file" ? fileName : "",
          fileMimeType: kind === "file" ? fileMimeType : "",
          fileSize: kind === "file" ? fileSize : 0,
          createdByName: creatorName,
        },
        kind === "file" ? fileDataUrl : undefined
      );
      resetForm();
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <GlassSheet open={open} onClose={onClose} title="Ajouter un document" eyebrow="Administration">
      <form className="stack" onSubmit={handleSubmit}>
        <div className="segmented" role="tablist" aria-label="Type de document">
          <button type="button" className={kind === "file" ? "is-active" : ""} onClick={() => setKind("file")}>
            <FileUp size={14} style={{ verticalAlign: "middle", marginRight: 4 }} /> Fichier
          </button>
          <button type="button" className={kind === "link" ? "is-active" : ""} onClick={() => setKind("link")}>
            <LinkIcon size={14} style={{ verticalAlign: "middle", marginRight: 4 }} /> Lien
          </button>
          <button type="button" className={kind === "note" ? "is-active" : ""} onClick={() => setKind("note")}>
            <StickyNote size={14} style={{ verticalAlign: "middle", marginRight: 4 }} /> Fiche texte
          </button>
        </div>

        <div className="form-grid cols-2">
          <div className="field">
            <label htmlFor="doc-title">Titre</label>
            <input
              id="doc-title"
              className="input"
              placeholder="Ex : Livret d'accueil 2027"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="doc-cat">Catégorie</label>
            <select
              id="doc-cat"
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value as DocCategory)}
            >
              {DOC_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="field">
          <label htmlFor="doc-sum">Résumé court (affiché dans l'icône info)</label>
          <input
            id="doc-sum"
            className="input"
            placeholder="1 phrase expliquant l'utilité du document"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </div>

        {kind === "file" && (
          <div className="field">
            <label htmlFor="doc-file">Fichier (PDF, PNG, JPEG, WebP, DOCX, TXT · max 650 Ko)</label>
            <input
              id="doc-file"
              type="file"
              className="input"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.txt"
              onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
            />
            {fileName && (
              <span className="muted small">
                Sélectionné : {fileName} ({Math.round(fileSize / 1024)} Ko)
              </span>
            )}
          </div>
        )}

        {kind === "link" && (
          <div className="field">
            <label htmlFor="doc-url">Lien externe (Ageval, SharePoint, Drive…)</label>
            <input
              id="doc-url"
              type="url"
              className="input"
              placeholder="https://cmslecourbe.ageval.fr/..."
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              required
            />
          </div>
        )}

        {kind === "note" && (
          <div className="field">
            <label htmlFor="doc-body">Contenu de la fiche</label>
            <textarea
              id="doc-body"
              className="textarea"
              style={{ minHeight: 160 }}
              placeholder="Rédigez ou collez ici les consignes…"
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              required
            />
          </div>
        )}

        {fileError && (
          <div className="banner" style={{ fontSize: 13 }}>
            {fileError}
          </div>
        )}

        <label className="row small" style={{ cursor: "pointer" }}>
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
          Épingler en haut (« À lire en priorité »)
        </label>

        <div className="stack-sm">
          <span className="small" style={{ fontWeight: 600, color: "var(--text-secondary)" }}>
            Métiers ciblés (laisser vide = tous les postes)
          </span>
          <div className="row-wrap">
            {JOB_ROLES.map((r) => (
              <button
                key={r.id}
                type="button"
                className={`chip ${targetRoleIds.includes(r.id) ? "is-active" : ""}`}
                style={{ padding: "5px 10px", fontSize: 12 }}
                onClick={() => toggleRole(r.id)}
              >
                {r.shortLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="row" style={{ justifyContent: "flex-end", gap: 10 }}>
          <button type="button" className="btn btn-glass" onClick={onClose}>
            Annuler
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting || !title.trim()}>
            {submitting ? "Enregistrement…" : "Publier"}
          </button>
        </div>
      </form>
    </GlassSheet>
  );
}

import { useMemo, useState } from "react";
import {
  Database,
  ExternalLink,
  FileText,
  FileUp,
  Link as LinkIcon,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from "lucide-react";
import { InfoTip } from "../components/InfoTip";
import { DOC_CATEGORIES } from "../data/defaultDocuments";
import type { DocCategory, MasDocument } from "../types/models";

interface DocumentsPageProps {
  documents: MasDocument[];
  selectedRoleId: string;
  isLiveSync: boolean;
  canManage: boolean;
  onOpenAdd: () => void;
  onOpenDoc: (doc: MasDocument) => void;
  onTogglePin: (doc: MasDocument) => Promise<void>;
  onDeleteDoc: (doc: MasDocument) => Promise<void>;
  onSeedDocs: () => Promise<void>;
}

const KIND_ICON = {
  file: FileUp,
  link: LinkIcon,
  note: StickyNote,
};

const KIND_LABEL = {
  file: "Fichier",
  link: "Lien",
  note: "Fiche",
};

export function DocumentsPage({
  documents,
  selectedRoleId,
  isLiveSync,
  canManage,
  onOpenAdd,
  onOpenDoc,
  onTogglePin,
  onDeleteDoc,
  onSeedDocs,
}: DocumentsPageProps) {
  const [category, setCategory] = useState<DocCategory | "Toutes" | "Mon poste">("Toutes");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((d) => {
      if (category === "Mon poste") {
        if (d.targetRoleIds.length > 0 && !d.targetRoleIds.includes(selectedRoleId)) return false;
      } else if (category !== "Toutes" && d.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q)
      );
    });
  }, [documents, category, selectedRoleId, query]);

  const pinnedDocs = filtered.filter((d) => d.pinned);
  const regularDocs = filtered.filter((d) => !d.pinned);

  const renderCard = (docItem: MasDocument) => {
    const Icon = KIND_ICON[docItem.kind] || FileText;
    return (
      <div
        key={docItem.id}
        className="glass-panel role-card pressable"
        role="button"
        tabIndex={0}
        onClick={() => onOpenDoc(docItem)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpenDoc(docItem);
          }
        }}
      >
        <div className="compact-card-head">
          <div className="row" style={{ gap: 10, minWidth: 0 }}>
            <div
              className="icon-tile"
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                background:
                  docItem.kind === "link"
                    ? "linear-gradient(135deg,#7c3aed,#6d28d9)"
                    : docItem.kind === "file"
                      ? "linear-gradient(135deg,#0ea5e9,#2563eb)"
                      : "linear-gradient(135deg,#0d9488,#0f766e)",
              }}
            >
              <Icon size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="row-wrap" style={{ gap: 6 }}>
                <span className="badge badge-soft">{docItem.category}</span>
                {docItem.pinned && (
                  <span
                    className="badge"
                    style={{ background: "rgba(217,119,6,0.16)", color: "#b45309" }}
                  >
                    <Pin size={11} /> Prioritaire
                  </span>
                )}
              </div>
            </div>
          </div>

          <InfoTip
            title={docItem.title}
            description={docItem.summary || "Document de référence MAS Centre Lecourbe."}
            bullets={[
              `Type : ${KIND_LABEL[docItem.kind]}`,
              `Ajouté par : ${docItem.createdByName || "Direction"}`,
              docItem.targetRoleIds.length > 0
                ? `Ciblé sur ${docItem.targetRoleIds.length} poste(s)`
                : "Visible pour tous les postes",
            ]}
          />
        </div>

        <strong style={{ fontSize: 15.5, lineHeight: 1.28 }}>{docItem.title}</strong>

        <div className="row-between" style={{ marginTop: "auto", width: "100%" }}>
          <span className="small" style={{ color: "var(--accent)", fontWeight: 600 }}>
            {docItem.kind === "link" ? (
              <span className="row" style={{ gap: 5 }}>
                Ouvrir <ExternalLink size={13} />
              </span>
            ) : docItem.kind === "file" ? (
              `Ouvrir (${Math.max(1, Math.round(docItem.fileSize / 1024))} Ko)`
            ) : (
              "Lire la fiche"
            )}
          </span>

          {canManage && (
            <div className="row" style={{ gap: 6 }}>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 30, height: 30 }}
                aria-label={docItem.pinned ? "Désépingler" : "Épingler"}
                onClick={(e) => {
                  e.stopPropagation();
                  void onTogglePin(docItem);
                }}
              >
                <Pin size={14} style={{ color: docItem.pinned ? "#d97706" : undefined }} />
              </button>
              <button
                type="button"
                className="icon-btn"
                style={{ width: 30, height: 30 }}
                aria-label="Supprimer le document"
                onClick={(e) => {
                  e.stopPropagation();
                  if (window.confirm(`Supprimer « ${docItem.title} » ?`)) {
                    void onDeleteDoc(docItem);
                  }
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="row-between" style={{ flexWrap: "wrap", alignItems: "flex-end" }}>
        <div>
          <span className="eyebrow">Ressources & Livrets</span>
          <div className="title-row">
            <h1 className="page-title">Documents utiles</h1>
            <InfoTip
              title="Documents utiles & espace Admin"
              description="Retrouvez ici le livret d'accueil, les fiches méthodes et les procédures clés."
              bullets={[
                "Les cadres et administrateurs peuvent ajouter des fichiers (PDF/Word/Image ≤ 650 Ko), des liens externes (Ageval, SharePoint, Drive) ou des fiches texte.",
                "Utilisez le filtre « Mon poste » pour afficher uniquement les documents pertinents pour votre métier.",
              ]}
            />
          </div>
        </div>

        <div className="row-wrap">
          {isLiveSync && canManage && documents.length === 0 && (
            <button type="button" className="btn btn-glass btn-sm" onClick={() => void onSeedDocs()}>
              <Database size={15} /> Charger les modèles
            </button>
          )}
          {canManage && (
            <button type="button" className="btn btn-primary" onClick={onOpenAdd}>
              <Plus size={18} /> Ajouter
            </button>
          )}
        </div>
      </div>

      <div style={{ position: "relative" }}>
        <Search
          size={18}
          style={{
            position: "absolute",
            left: 14,
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--text-tertiary)",
            pointerEvents: "none",
          }}
        />
        <input
          type="search"
          className="input"
          style={{ paddingLeft: 42 }}
          placeholder="Rechercher un livret, protocole, fiche…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="chip-row scroll-x">
        {(["Toutes", "Mon poste", ...DOC_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip ${category === cat ? "is-active" : ""}`}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel" style={{ padding: 28, textAlign: "center" }}>
          <FileText size={28} style={{ color: "var(--text-tertiary)", marginBottom: 8 }} />
          <strong style={{ display: "block" }}>Aucun document trouvé</strong>
          {canManage && (
            <button type="button" className="btn btn-glass btn-sm mt-2" onClick={onOpenAdd}>
              Ajouter le premier document
            </button>
          )}
        </div>
      ) : (
        <div className="stack" style={{ gap: 20 }}>
          {pinnedDocs.length > 0 && (
            <section>
              <h2 className="section-title">À lire en priorité</h2>
              <div className="cards-grid cols-3">{pinnedDocs.map(renderCard)}</div>
            </section>
          )}

          {regularDocs.length > 0 && (
            <section>
              <h2 className="section-title">Bibliothèque</h2>
              <div className="cards-grid cols-3">{regularDocs.map(renderCard)}</div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

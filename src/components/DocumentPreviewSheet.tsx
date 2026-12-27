import { Download, ExternalLink } from "lucide-react";
import { GlassSheet } from "./GlassSheet";
import type { MasDocument } from "../types/models";

interface DocumentPreviewSheetProps {
  docItem: MasDocument | null;
  fileDataUrl: string | null;
  loadingFile: boolean;
  onClose: () => void;
}

export function DocumentPreviewSheet({
  docItem,
  fileDataUrl,
  loadingFile,
  onClose,
}: DocumentPreviewSheetProps) {
  if (!docItem) return null;

  const isImage = docItem.fileMimeType.startsWith("image/");
  const isPdf = docItem.fileMimeType === "application/pdf";

  return (
    <GlassSheet
      open={Boolean(docItem)}
      onClose={onClose}
      title={docItem.title}
      eyebrow={docItem.category}
      wide
      headerExtra={
        docItem.summary ? <p className="muted small mt-1" style={{ marginBottom: 0 }}>{docItem.summary}</p> : undefined
      }
    >
      <div className="stack">
        {docItem.kind === "note" && (
          <div className="glass-panel" style={{ padding: 18 }}>
            <pre className="doc-body-pre">{docItem.bodyText}</pre>
          </div>
        )}

        {docItem.kind === "link" && (
          <div className="glass-panel stack" style={{ padding: 20 }}>
            <span className="muted small">Ressource hébergée à l'extérieur :</span>
            <a
              href={docItem.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
              style={{ alignSelf: "flex-start" }}
            >
              Ouvrir le lien <ExternalLink size={16} />
            </a>
          </div>
        )}

        {docItem.kind === "file" && (
          <div className="stack">
            {loadingFile ? (
              <div className="muted" style={{ padding: 24, textAlign: "center" }}>
                Chargement du fichier…
              </div>
            ) : fileDataUrl ? (
              <>
                <div className="row-between">
                  <span className="muted small">
                    {docItem.fileName} · {Math.round(docItem.fileSize / 1024)} Ko
                  </span>
                  <a
                    href={fileDataUrl}
                    download={docItem.fileName || "document"}
                    className="btn btn-primary btn-sm"
                  >
                    <Download size={15} /> Télécharger
                  </a>
                </div>
                {isImage && (
                  <img
                    src={fileDataUrl}
                    alt={docItem.title}
                    style={{ maxWidth: "100%", borderRadius: 16, border: "1px solid var(--glass-border-subtle)" }}
                  />
                )}
                {isPdf && (
                  <iframe
                    src={fileDataUrl}
                    title={docItem.title}
                    className="doc-preview-frame"
                  />
                )}
                {!isImage && !isPdf && (
                  <div className="glass-panel" style={{ padding: 18 }}>
                    <p className="muted small" style={{ margin: 0 }}>
                      Aperçu non disponible pour ce format. Utilisez le bouton Télécharger ci-dessus.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="banner">
                Fichier introuvable ou droits insuffisants pour le télécharger.
              </div>
            )}
          </div>
        )}
      </div>
    </GlassSheet>
  );
}

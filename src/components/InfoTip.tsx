import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Info, X } from "lucide-react";

interface InfoTipProps {
  title: string;
  description?: string;
  bullets?: string[];
  warning?: string;
  label?: string;
  size?: "sm" | "md";
  children?: ReactNode;
}

export function InfoTip({
  title,
  description,
  bullets,
  warning,
  label,
  size = "sm",
  children,
}: InfoTipProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={`info-btn ${size === "md" ? "is-md" : ""} ${label ? "has-label" : ""} pressable`}
        aria-label={`Informations : ${title}`}
        title={title}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
      >
        <Info size={size === "md" ? 16 : 14} strokeWidth={2.2} />
        {label && <span>{label}</span>}
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                className="info-popover-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (e.target === e.currentTarget) setOpen(false);
                }}
              >
                <motion.div
                  className="info-card"
                  role="dialog"
                  aria-modal="true"
                  aria-label={title}
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 8 }}
                  transition={{ type: "spring", bounce: 0, duration: 0.24 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="row-between" style={{ alignItems: "flex-start", gap: 12 }}>
                    <div className="row" style={{ gap: 8 }}>
                      <span
                        className="icon-tile"
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 10,
                          background: "linear-gradient(135deg,#0ea5e9,#2563eb)",
                        }}
                      >
                        <Info size={15} />
                      </span>
                      <strong style={{ fontSize: 16, lineHeight: 1.25 }}>{title}</strong>
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      style={{ width: 32, height: 32 }}
                      onClick={() => setOpen(false)}
                      aria-label="Fermer"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {description && (
                    <p style={{ margin: "12px 0 0", fontSize: 14.5, color: "var(--text-secondary)", lineHeight: 1.52 }}>
                      {description}
                    </p>
                  )}

                  {bullets && bullets.length > 0 && (
                    <ul
                      style={{
                        margin: "12px 0 0",
                        paddingLeft: 18,
                        fontSize: 14,
                        color: "var(--text-secondary)",
                        lineHeight: 1.5,
                      }}
                    >
                      {bullets.map((b) => (
                        <li key={b} style={{ marginBottom: 4 }}>
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}

                  {children && <div className="mt-2">{children}</div>}

                  {warning && (
                    <div className="banner mt-2" style={{ fontSize: 13 }}>
                      <span className="row" style={{ gap: 8 }}>
                        <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                        <span>{warning}</span>
                      </span>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}

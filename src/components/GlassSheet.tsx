import { useEffect, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls, type PanInfo } from "motion/react";
import { X } from "lucide-react";

interface GlassSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  wide?: boolean;
  headerExtra?: ReactNode;
  children: ReactNode;
}

export function GlassSheet({
  open,
  onClose,
  title,
  eyebrow,
  wide = false,
  headerExtra,
  children,
}: GlassSheetProps) {
  const dragControls = useDragControls();
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 780 : false
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 779px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 480) {
      onClose();
    }
  };

  const startHeaderDrag = (e: ReactPointerEvent) => {
    if (!isMobile) return;
    // Don't start a sheet drag when tapping interactive controls inside the header
    if ((e.target as HTMLElement).closest("button, a, input, select, textarea")) return;
    dragControls.start(e);
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className={`glass-sheet ${wide ? "wide" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={
              isMobile
                ? { y: "100%" }
                : { opacity: 0, scale: 0.96, y: 14 }
            }
            animate={
              isMobile
                ? { y: 0 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              isMobile
                ? { y: "100%", transition: { duration: 0.26, ease: [0.32, 0.72, 0, 1] } }
                : {
                    opacity: 0,
                    scale: 0.965,
                    y: 10,
                    transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
                  }
            }
            transition={
              isMobile
                ? { duration: 0.36, ease: [0.32, 0.72, 0, 1] }
                : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
            }
            drag={isMobile ? "y" : false}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={isMobile ? handleDragEnd : undefined}
          >
            <div
              className="sheet-grabber-wrap drag-handle"
              aria-hidden="true"
              onPointerDown={(e) => {
                if (isMobile) dragControls.start(e);
              }}
            >
              <div className="sheet-grabber" />
            </div>

            <div className="sheet-header" onPointerDown={startHeaderDrag}>
              <div style={{ minWidth: 0, flex: 1 }}>
                {eyebrow && (
                  <span className="eyebrow" style={{ marginBottom: 4 }}>
                    {eyebrow}
                  </span>
                )}
                <h2 className="sheet-title">{title}</h2>
                {headerExtra}
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={onClose}
                aria-label="Fermer"
                style={{ flexShrink: 0 }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="sheet-scroll">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

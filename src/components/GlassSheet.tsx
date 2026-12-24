import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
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
    // Apple momentum projection feel: dismiss when dragged far or flicked downward quickly.
    if (info.offset.y > 110 || info.velocity.y > 480) {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="sheet-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className={`glass-sheet ${wide ? "wide" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={isMobile ? { y: "100%" } : { opacity: 0, scale: 0.96, y: 18 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { y: "100%" } : { opacity: 0, scale: 0.97, y: 14 }}
            transition={{ type: "spring", bounce: isMobile ? 0.14 : 0, duration: 0.34 }}
            drag={isMobile ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.5 }}
            onDragEnd={isMobile ? handleDragEnd : undefined}
          >
            <div className="sheet-grabber-wrap drag-handle" aria-hidden="true">
              <div className="sheet-grabber" />
            </div>

            <div className="sheet-header">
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
    </AnimatePresence>
  );
}

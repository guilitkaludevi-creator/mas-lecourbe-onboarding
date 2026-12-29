import { motion } from "motion/react";

const COLORS = ["#0a84ff", "#10b981", "#f59e0b", "#6366f1", "#ec4899", "#14b8a6"];

interface CelebrationBurstProps {
  /** Increment or change this key to replay the celebratory burst */
  triggerKey: number;
  size?: number;
}

export function triggerHaptic(pattern: number | number[] = 12): void {
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(pattern);
    } catch {
      /* ignore on unsupported devices */
    }
  }
}

export function CelebrationBurst({ triggerKey, size = 56 }: CelebrationBurstProps) {
  if (triggerKey <= 0) return null;

  // Respect prefers-reduced-motion
  if (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  ) {
    return null;
  }

  const particles = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * Math.PI * 2;
    const distance = size * (0.58 + (i % 2) * 0.24);
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      color: COLORS[i % COLORS.length],
      dotSize: i % 2 === 0 ? 7 : 5,
    };
  });

  return (
    <span
      key={triggerKey}
      aria-hidden="true"
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: 0,
        height: 0,
        pointerEvents: "none",
        zIndex: 10,
      }}
    >
      {/* Translucent ripple ring */}
      <motion.span
        initial={{ scale: 0.35, opacity: 0.8 }}
        animate={{ scale: 2.1, opacity: 0 }}
        transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
        style={{
          position: "absolute",
          left: -18,
          top: -18,
          width: 36,
          height: 36,
          borderRadius: "50%",
          border: "2.5px solid #10b981",
        }}
      />
      {/* Radial confetti dots */}
      {particles.map((p, idx) => (
        <motion.span
          key={idx}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
          animate={{ x: p.x, y: p.y, scale: [1.15, 0.8, 0], opacity: [1, 0.9, 0] }}
          transition={{ duration: 0.58, ease: [0.16, 1, 0.3, 1], delay: (idx % 3) * 0.02 }}
          style={{
            position: "absolute",
            left: -p.dotSize / 2,
            top: -p.dotSize / 2,
            width: p.dotSize,
            height: p.dotSize,
            borderRadius: "50%",
            background: p.color,
            boxShadow: `0 0 8px ${p.color}88`,
          }}
        />
      ))}
    </span>
  );
}

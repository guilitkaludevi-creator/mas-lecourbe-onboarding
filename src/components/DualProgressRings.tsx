import { motion } from "motion/react";

interface DualProgressRingsProps {
  outerPct: number; // Newcomer missions progress (0-100)
  innerPct: number; // Facility teams preparation progress (0-100)
  size?: number;
}

export function DualProgressRings({
  outerPct,
  innerPct,
  size = 112,
}: DualProgressRingsProps) {
  const outer = Math.max(0, Math.min(100, Math.round(outerPct)));
  const inner = Math.max(0, Math.min(100, Math.round(innerPct)));

  const stroke = 10;
  const gap = 5;
  const rOuter = (size - stroke) / 2;
  const rInner = rOuter - stroke - gap;
  const cOuter = 2 * Math.PI * rOuter;
  const cInner = 2 * Math.PI * rInner;

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        flexShrink: 0,
        display: "grid",
        placeItems: "center",
      }}
      role="img"
      aria-label={`Mes missions ${outer}%, préparation équipe ${inner}%`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
        <defs>
          <linearGradient id="ring-outer-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0a84ff" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
          <linearGradient id="ring-inner-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>

        {/* Outer Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rOuter}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.11"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={rOuter}
          fill="none"
          stroke="url(#ring-outer-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={cOuter}
          initial={{ strokeDashoffset: cOuter }}
          animate={{ strokeDashoffset: cOuter * (1 - outer / 100) }}
          transition={{ type: "spring", bounce: 0.12, duration: 0.75 }}
        />

        {/* Inner Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={rInner}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.11"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={rInner}
          fill="none"
          stroke="url(#ring-inner-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={cInner}
          initial={{ strokeDashoffset: cInner }}
          animate={{ strokeDashoffset: cInner * (1 - inner / 100) }}
          transition={{ type: "spring", bounce: 0.12, duration: 0.75, delay: 0.08 }}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          lineHeight: 1.05,
        }}
      >
        <strong style={{ fontSize: 19, letterSpacing: "-0.03em" }} className="tabular-nums">
          {outer}%
        </strong>
        <span style={{ fontSize: 9.5, color: "var(--text-tertiary)", marginTop: 2, fontWeight: 600 }}>
          Missions
        </span>
      </div>
    </div>
  );
}

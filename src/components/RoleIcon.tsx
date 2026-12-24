import {
  Activity,
  Armchair,
  Brain,
  Briefcase,
  ClipboardCheck,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Scale,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UtensilsCrossed,
  Waves,
  Wrench,
  type LucideProps,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  Activity,
  Armchair,
  Brain,
  Briefcase,
  ClipboardCheck,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Scale,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UtensilsCrossed,
  Waves,
  Wrench,
};

export function RoleIcon({ name, size = 20, strokeWidth = 2 }: { name: string; size?: number; strokeWidth?: number }) {
  const Icon = ICON_MAP[name] || Briefcase;
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" />;
}

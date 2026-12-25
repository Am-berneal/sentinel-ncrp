// Small pill-shaped label used everywhere a status needs to be shown at a
// glance (triage state, risk level, AI-vs-officer provenance, etc.).
// "ai-suggested" is the one variant with special meaning in this project:
// it renders with a dashed border, matching the system-wide rule that any
// AI-generated finding must look visually unverified until an officer
// confirms it (see DECISIONS.md / the project's human-in-the-loop design).
import { motion } from "framer-motion";
import type { ReactNode } from "react";

type BadgeVariant =
  | "ai-suggested"
  | "officer-confirmed"
  | "escalate"
  | "warning"
  | "neutral"
  | "gold";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  "ai-suggested":
    "bg-ai-badge-bg text-ai-badge-text border border-dashed border-outline-variant",
  "officer-confirmed": "bg-confirmed-bg text-confirmed-text border border-confirmed-text/30",
  escalate: "bg-error-container text-on-error-container border border-error/40",
  warning: "bg-warning-bg text-warning-text border border-warning-text/30",
  neutral: "bg-surface-container text-on-surface-variant border border-outline-variant",
  gold: "bg-secondary-container text-on-secondary-container border border-secondary/40",
};

export function Badge({
  variant = "neutral",
  icon,
  children,
}: {
  variant?: BadgeVariant;
  icon?: string;
  children: ReactNode;
}) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
      className={`inline-flex items-center gap-1 rounded-full px-gutter-sm py-[2px] text-label-sm font-label ${VARIANT_CLASSES[variant]}`}
    >
      {icon && (
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </motion.span>
  );
}

import { motion } from "framer-motion";
import type { GoldenHourStatus } from "../types/domain";

// Research-grounded (see golden_hour.py docstring): India's 1930 helpline
// publicizes a 70-80% fund-freeze success rate inside the first "golden
// hour," dropping to ~15-20% beyond it. Rendered as a live countdown, not
// a static label, so the urgency is visible at a glance rather than
// buried in a timestamp column.
const BAND_STYLE: Record<GoldenHourStatus["band"], { bg: string; text: string; icon: string; label: string }> = {
  critical_window: { bg: "bg-error-container", text: "text-on-error-container", icon: "bolt", label: "Critical Window" },
  golden_hour: { bg: "bg-warning-bg", text: "text-warning-text", icon: "hourglass_top", label: "Golden Hour" },
  extended_window: { bg: "bg-ai-badge-bg", text: "text-ai-badge-text", icon: "hourglass_bottom", label: "Extended Window" },
  degraded_window: { bg: "bg-surface-container", text: "text-on-surface-variant", icon: "hourglass_disabled", label: "Window Elapsed" },
};

export function GoldenHourBadge({ status, compact = false }: { status: GoldenHourStatus; compact?: boolean }) {
  const style = BAND_STYLE[status.band];
  if (compact) {
    return (
      <motion.span
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`inline-flex items-center gap-1 rounded-full px-gutter-sm py-[2px] text-label-sm font-label ${style.bg} ${style.text}`}
      >
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">{style.icon}</span>
        {style.label} · {Math.round(status.elapsed_minutes)}m
      </motion.span>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex flex-col gap-1 rounded-md p-gutter-md ${style.bg} ${style.text}`}
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 font-label text-label-lg">
          <span className="material-symbols-outlined" aria-hidden="true">{style.icon}</span>
          1930 Fund-Freeze Window · {style.label}
        </span>
        <span className="font-mono text-title-md tabular-nums">{Math.round(status.elapsed_minutes)} min elapsed</span>
      </div>
      <p className="text-body-sm">{status.likelihood_note}</p>
      {status.minutes_remaining_in_golden_hour > 0 && (
        <p className="text-body-sm font-label">
          ~{Math.round(status.minutes_remaining_in_golden_hour)} min left in the highest-probability window
        </p>
      )}
    </motion.div>
  );
}

import { motion } from "framer-motion";

// Small, reusable loading indicator for the brief window between a
// page mounting and its first `safeFetch` resolving. Added because
// several detail pages (Complaint Detail, Legal Document Preview)
// previously rendered a blank white screen during that window instead of
// anything at all -- which, on a slower connection or a cold backend
// start, reads as "broken", not "loading". Deliberately understated (a
// pulsing icon + a one-line message), matching the rest of the app's
// "no decorative bounce" motion guidance rather than a heavy spinner.
export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-gutter-sm py-section text-center">
      <motion.span
        className="material-symbols-outlined text-[32px] text-outline"
        aria-hidden="true"
        animate={{ opacity: [0.35, 1, 0.35] }}
        transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
      >
        sync
      </motion.span>
      <p className="text-body-sm text-on-surface-variant">{label}</p>
    </div>
  );
}

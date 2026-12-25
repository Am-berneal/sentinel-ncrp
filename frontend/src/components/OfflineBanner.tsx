// Collapsible warning strip a page shows when its data came from the local
// mock fallback instead of the live FastAPI backend (see lib/api.ts's
// `safeFetch`/`degraded` pattern) -- makes the degraded state visible to the
// officer rather than silently showing stale/sample data as if it were live.
import { AnimatePresence, motion } from "framer-motion";

export function OfflineBanner({ show, message }: { show: boolean; message: string }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
          className="overflow-hidden"
        >
          <div className="flex items-center gap-gutter-sm rounded bg-warning-bg text-warning-text px-gutter-md py-gutter-sm text-body-sm">
            <motion.span
              animate={{ rotate: [0, -15, 15, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 2 }}
              className="material-symbols-outlined text-title-md"
              aria-hidden="true"
            >
              cloud_off
            </motion.span>
            <span>{message}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

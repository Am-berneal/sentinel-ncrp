// Shown in place of a list/table/panel once it's confirmed empty (not while
// still loading -- see LoadingState.tsx, which several pages render first so
// this never flashes misleadingly before real data has arrived).
import { motion } from "framer-motion";

export function EmptyState({
  icon,
  title,
  hint,
}: {
  icon: string;
  title: string;
  hint?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
      className="flex flex-col items-center justify-center gap-gutter-sm py-section text-center"
    >
      <span className="material-symbols-outlined text-[40px] text-outline" aria-hidden="true">
        {icon}
      </span>
      <p className="text-body-md text-on-surface-variant max-w-sm">{title}</p>
      {hint && <p className="text-body-sm text-outline">{hint}</p>}
    </motion.div>
  );
}

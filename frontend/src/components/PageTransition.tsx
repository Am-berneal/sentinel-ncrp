import { motion } from "framer-motion";
import type { ReactNode } from "react";

// Route-level transition. Kept subtle and fast (220ms) per the design
// system's own motion guidance ("fast, understated, strictly functional
// ... no decorative bounce") — this is a workbench officers use all
// shift, not a marketing site, so a flashy page transition would read
// as wrong for the product, not just wrong for the brief.
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
      className="flex-1 flex flex-col"
    >
      {children}
    </motion.div>
  );
}

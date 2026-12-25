import { motion } from "framer-motion";
import type { ReactNode } from "react";

interface CardProps {
  children: ReactNode;
  interactive?: boolean;
  dashed?: boolean; // AI-suggested / unverified containers use a dashed border
  className?: string;
  onClick?: () => void;
  delay?: number;
}

export function Card({ children, interactive, dashed, className = "", onClick, delay = 0 }: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay, ease: [0.2, 0, 0, 1] }}
      whileHover={interactive ? { y: -2, boxShadow: "0 4px 14px rgba(18,43,82,0.08)" } : undefined}
      onClick={onClick}
      className={`rounded-md bg-surface text-on-surface p-gutter-lg ${
        dashed ? "border border-dashed border-outline-variant" : "border border-outline-variant"
      } ${interactive ? "cursor-pointer" : ""} ${className}`}
    >
      {children}
    </motion.div>
  );
}

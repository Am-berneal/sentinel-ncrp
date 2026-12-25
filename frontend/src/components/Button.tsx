// Shared button used across every page instead of a raw <button>, so the
// five visual styles (primary/secondary/danger/ghost/icon-only) and the
// small press/hover animation stay consistent everywhere.
import { motion } from "framer-motion";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost" | "icon";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: "bg-secondary text-on-secondary hover:opacity-90",
  secondary:
    "bg-transparent border border-outline-variant text-on-surface hover:bg-surface-container",
  danger: "bg-error text-on-error hover:opacity-90",
  ghost: "bg-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container",
  icon: "bg-transparent text-on-surface-variant hover:text-on-surface p-gutter-xs rounded-full",
};

// Omit the DOM event handlers whose types collide with Framer Motion's
// own (animation/drag) handler signatures on motion.button.
type NativeButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration" | "onDrag" | "onDragStart" | "onDragEnd"
>;

interface ButtonProps extends NativeButtonProps {
  variant?: ButtonVariant;
  icon?: string;
  children?: ReactNode;
}

export function Button({ variant = "primary", icon, children, className = "", ...rest }: ButtonProps) {
  const isIconOnly = variant === "icon";
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      whileHover={{ scale: isIconOnly ? 1.08 : 1.015 }}
      transition={{ duration: 0.1, ease: "easeOut" }}
      className={`inline-flex items-center justify-center gap-gutter-sm font-label text-label-lg rounded transition-colors duration-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm-gold disabled:opacity-50 disabled:pointer-events-none ${
        isIconOnly ? "" : "px-gutter-lg py-gutter-sm"
      } ${VARIANT_CLASSES[variant]} ${className}`}
      {...rest}
    >
      {icon && (
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </motion.button>
  );
}

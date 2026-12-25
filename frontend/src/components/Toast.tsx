// Stacked notification cards (top-right) for new escalations / fraud-ring
// joins. `ToastStack` is a dumb renderer; `useDemoToasts` below is its only
// current caller and is explicitly a scripted demo trigger (fixed delays,
// fixed content), not a live push-notification channel -- see its own
// comment for why that distinction matters.
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

export interface ToastItem {
  id: string;
  icon: string;
  message: string;
  variant: "escalate" | "ring";
}

export function ToastStack({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: string) => void }) {
  return (
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-gutter-sm w-full max-w-sm pointer-events-none">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, x: 60, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 60, scale: 0.95 }}
            transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
            className={`pointer-events-auto rounded-md border px-gutter-md py-gutter-sm flex items-start gap-gutter-sm bg-surface shadow-sm ${
              toast.variant === "escalate" ? "border-error/40" : "border-secondary/40"
            }`}
          >
            <span
              className={`material-symbols-outlined text-title-md ${
                toast.variant === "escalate" ? "text-error" : "text-gold-text"
              }`}
              aria-hidden="true"
            >
              {toast.icon}
            </span>
            <p className="flex-1 text-body-sm text-on-surface">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss"
              className="text-outline hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                close
              </span>
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// Auto-fires a couple of demo toasts shortly after mount, so the
// animation is visible without needing a live backend push channel —
// honest about being a demo trigger, not a real alert bus.
export function useDemoToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const t1 = setTimeout(() => {
      setToasts((prev) => [
        ...prev,
        { id: "t-5102", icon: "priority_high", message: "New high-priority complaint: #5102 — Phishing & Fake Portal Fraud", variant: "escalate" },
      ]);
    }, 2500);
    const t2 = setTimeout(() => {
      setToasts((prev) => [
        ...prev,
        { id: "t-5098", icon: "hub", message: "Complaint #5098 joined CLUSTER-TN-09", variant: "ring" },
      ]);
    }, 5500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const dismiss = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return { toasts, dismiss };
}

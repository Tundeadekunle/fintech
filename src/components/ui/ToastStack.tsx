"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, AlertTriangle, XCircle, X } from "lucide-react";
import { useFinance } from "@/context/FinanceContext";

export function ToastStack() {
  const { toasts, dismissToast } = useFinance();

  return (
    <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 w-[360px] max-w-[calc(100vw-2.5rem)] pointer-events-none">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const Icon =
            toast.variant === "success"
              ? CheckCircle2
              : toast.variant === "warning"
                ? AlertTriangle
                : toast.variant === "error"
                  ? XCircle
                  : Info;

          const accentColor =
            toast.variant === "success"
              ? "text-emerald-400"
              : toast.variant === "warning"
                ? "text-amber-400"
                : toast.variant === "error"
                  ? "text-rose-400"
                  : "text-sky-400";

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="pointer-events-auto glass-panel rounded-2xl p-3.5 shadow-2xl shadow-black/30 flex items-start gap-3"
            >
              <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${accentColor}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-ink leading-tight">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                    {toast.description}
                  </p>
                )}
              </div>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-ink-muted hover:text-ink transition-colors p-1 rounded-lg"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

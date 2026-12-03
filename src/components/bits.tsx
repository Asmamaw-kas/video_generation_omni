"use client";

import { useCallback, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Clapperboard, Crown, Info, Lock, X } from "lucide-react";

/* ---------------- logo ---------------- */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="relative grid place-items-center rounded-xl"
        style={{
          width: size,
          height: size,
          background: "linear-gradient(135deg,#7c3aed 0%,#4f46e5 55%,#06b6d4 100%)",
          boxShadow: "0 6px 22px rgba(109,88,246,.45)",
        }}
      >
        <Clapperboard size={size * 0.52} color="#fff" strokeWidth={2.2} />
      </div>
      <div className="leading-none">
        <div className="font-display text-[17px] font-bold tracking-tight">
          Video<span className="text-gradient">AI</span>
        </div>
        <div className="mt-1 text-[8.5px] font-semibold uppercase tracking-[0.28em] text-white/35">
          Gemini Omni 1.2
        </div>
      </div>
    </div>
  );
}

/* ---------------- plan badge ---------------- */
export function PlanBadge({ premium }: { premium: boolean }) {
  if (premium) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-gradient-to-r from-amber-400/20 to-orange-500/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300">
        <Crown size={12} strokeWidth={2.5} /> Premium
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
      Free trial
    </span>
  );
}

/* ---------------- chip ---------------- */
export function Chip({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/45 px-2 py-0.5 text-[10px] font-semibold text-white/80 backdrop-blur ${className}`}
    >
      {children}
    </span>
  );
}

/* ---------------- spinner ---------------- */
export function Spinner({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      className={`animate-spin-slow inline-block rounded-full border-2 border-white/20 border-t-white ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

/* ---------------- toasts ---------------- */
type ToastIcon = "info" | "lock" | "check";
export type Toast = { id: number; msg: string; icon: ToastIcon };

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((msg: string, icon: ToastIcon = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, msg, icon }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);
  return { toasts, push };
}

export function ToastHost({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-6">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 500, damping: 32 }}
            className="glass flex max-w-full items-center gap-2 rounded-2xl px-4 py-2.5 text-[13px] font-medium text-white/90 shadow-2xl"
          >
            {t.icon === "lock" && <Lock size={14} className="shrink-0 text-amber-300" />}
            {t.icon === "check" && <Check size={14} className="shrink-0 text-emerald-400" />}
            {t.icon === "info" && <Info size={14} className="shrink-0 text-cyan-300" />}
            <span className="leading-snug">{t.msg}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- bottom sheet ---------------- */
export function Sheet({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 420, damping: 40 }}
            className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[430px] rounded-t-[28px] border border-white/10 bg-[#0b0b14] p-5 pb-8"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15" />
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ---------------- screen transition wrapper ---------------- */
export function Screen({ children, k }: { children: ReactNode; k: string }) {
  return (
    <motion.div
      key={k}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -14 }}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}
    >
      {children}
    </motion.div>
  );
}

/* ---------------- close icon re-export ---------------- */
export { X };

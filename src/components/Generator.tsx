"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  Clock,
  Crown,
  Download,
  Film,
  Lock,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { ClientConfig, ClientGeneration, ClientUser } from "@/lib/client";
import { haptic } from "@/lib/client";
import { Chip, Sheet } from "./bits";

type Notify = (msg: string, icon?: "info" | "lock" | "check") => void;

/* ================= HOME ================= */
export function GeneratorHome({
  user,
  config,
  generations,
  onGenerate,
  onUpsell,
  onOpenGeneration,
  notify,
}: {
  user: ClientUser;
  config: ClientConfig;
  generations: ClientGeneration[];
  onGenerate: (prompt: string, duration: number) => void;
  onUpsell: () => void;
  onOpenGeneration: (g: ClientGeneration) => void;
  notify: Notify;
}) {
  const [prompt, setPrompt] = useState(config.defaultPrompt);
  const [duration, setDuration] = useState(config.trialDuration);
  const [sheetOpen, setSheetOpen] = useState(false);

  const locked = !user.isPremium;
  const exhausted = locked && user.trialUsed;

  const options = [
    { value: config.trialDuration, label: "30 seconds", note: "Free trial", premium: false },
    { value: config.premiumDuration, label: "1 minute", note: "Premium", premium: true },
  ];

  return (
    <div className="space-y-5">
      {/* hero */}
      <div className="pt-1">
        <h1 className="font-display text-[34px] font-bold leading-[1.04] tracking-tight">
          Type it.
          <br />
          <span className="text-gradient">Watch it.</span>
        </h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-white/45">
          Cinematic AI video generated from a single sentence.
        </p>
      </div>

      {/* prompt card */}
      <div className="glass relative overflow-hidden rounded-3xl p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">
            Prompt
          </span>
          {locked ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/6 px-2 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-white/45">
              <Lock size={10} /> Default on trial
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-violet-300">
              <Sparkles size={10} /> Custom
            </span>
          )}
        </div>

        <div
          className={locked ? "locked-field rounded-2xl" : ""}
          onClick={() => {
            if (locked) {
              haptic("light");
              notify("Custom prompts are a Premium feature", "lock");
            }
          }}
        >
          <textarea
            value={locked ? config.defaultPrompt : prompt}
            onChange={(e) => setPrompt(e.target.value)}
            readOnly={locked}
            rows={10}
            spellCheck={false}
            className={`w-full resize-none rounded-2xl bg-transparent p-1 text-[14.5px] leading-relaxed outline-none placeholder:text-white/25 ${
              locked ? "cursor-not-allowed text-white/55" : "text-white/90"
            }`}
            placeholder="Describe your video..."
          />
        </div>

        {locked && (
          <button
            onClick={onUpsell}
            className="mt-1 flex w-full items-center gap-2 rounded-xl border border-amber-300/15 bg-amber-400/8 px-3 py-2 text-left text-[11.5px] font-medium text-amber-200/90"
          >
            <Crown size={13} className="shrink-0" />
            Upgrade to write your own prompts
          </button>
        )}
      </div>

      {/* duration */}
      <div className="glass flex items-center justify-between rounded-3xl p-4">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">
            Duration
          </div>
          <div className="mt-1 flex items-center gap-2 text-[14px] font-semibold">
            <Clock size={14} className="text-cyan-300" />
            {duration}s
            {duration > config.trialDuration && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-300">
                <Crown size={9} /> Premium
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => {
            haptic("light");
            setSheetOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-4 py-2.5 text-[12.5px] font-semibold text-white/85"
        >
          {duration === config.trialDuration ? "30 sec" : "1 min"}
          <ChevronDown size={14} className="text-white/50" />
        </button>
      </div>

      {/* generate CTA */}
      {exhausted ? (
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            haptic("medium");
            onUpsell();
          }}
          className="btn-amber flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[15px] font-bold text-white"
        >
          <Crown size={17} strokeWidth={2.4} />
          Unlock Premium — {config.price} ETB
        </motion.button>
      ) : (
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={() => {
            haptic("medium");
            onGenerate(locked ? config.defaultPrompt : prompt.trim() || config.defaultPrompt, duration);
          }}
          className="btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[15px] font-bold text-white"
        >
          <Sparkles size={17} strokeWidth={2.4} />
          {locked ? "Generate free video" : "Generate video"}
        </motion.button>
      )}
      {!exhausted && locked && (
        <p className="-mt-3 text-center text-[11px] text-white/35">
          1 free render included · 30 seconds · default prompt
        </p>
      )}

      {/* history */}
      {generations.length > 0 && (
        <div className="pt-1">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">
              Your renders
            </span>
            <Film size={13} className="text-white/30" />
          </div>
          <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
            {generations.map((g) => (
              <motion.button
                key={g.id}
                whileTap={{ scale: 0.95 }}
                onClick={() => onOpenGeneration(g)}
                className="relative w-32 shrink-0 overflow-hidden rounded-2xl border border-white/10"
              >
                <div className="aspect-video w-full bg-white/5">
                  {g.poster ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.poster} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full w-full place-items-center">
                      <Play size={16} className="text-white/40" />
                    </div>
                  )}
                </div>
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent p-1.5 pt-4">
                  <Chip>{g.durationSeconds}s</Chip>
                  {g.kind === "premium" && <Crown size={10} className="text-amber-300" />}
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* duration sheet */}
      <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)}>
        <div className="mb-3 text-[11px] font-bold uppercase tracking-[0.22em] text-white/40">
          Video length
        </div>
        <div className="space-y-2.5">
          {options.map((o) => {
            const isLocked = o.premium && locked;
            const selected = duration === o.value;
            return (
              <button
                key={o.value}
                onClick={() => {
                  if (isLocked) {
                    haptic("light");
                    notify("1-minute videos are Premium only", "lock");
                    return;
                  }
                  haptic("light");
                  setDuration(o.value);
                  setSheetOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                  selected
                    ? "border-violet-400/50 bg-violet-500/12"
                    : "border-white/10 bg-white/4"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`grid h-10 w-10 place-items-center rounded-xl ${
                      o.premium
                        ? "bg-gradient-to-br from-amber-400/25 to-orange-500/25 text-amber-300"
                        : "bg-cyan-400/12 text-cyan-300"
                    }`}
                  >
                    <Clock size={17} />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold">{o.label}</div>
                    <div className="text-[11px] text-white/40">{o.note}</div>
                  </div>
                </div>
                {isLocked ? (
                  <Lock size={15} className="text-amber-300/80" />
                ) : selected ? (
                  <Check size={16} className="text-violet-300" />
                ) : null}
              </button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}

/* ================= GENERATING ================= */
const STEPS = [
  "Parsing your prompt",
  "Dreaming keyframes",
  "Rendering frames",
  "Applying color grade",
  "Upscaling to HD",
  "Final touches",
];

export function GeneratingView({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0);
  const done = useRef(false);

  useEffect(() => {
    const controls = animate(0, 100, {
      duration: 6.2,
      ease: [0.25, 0.7, 0.35, 1],
      onUpdate: (v) => setProgress(v),
      onComplete: () => {
        if (!done.current) {
          done.current = true;
          onDone();
        }
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stepIdx = Math.min(STEPS.length - 1, Math.floor((progress / 100) * STEPS.length));
  const R = 52;
  const C = 2 * Math.PI * R;

  return (
    <div className="space-y-6 pt-4">
      <div className="glass scanline relative overflow-hidden rounded-3xl">
        <div className="shimmer aspect-video w-full" />
        <div className="absolute inset-0 grid place-items-center">
          <div className="relative">
            <svg width="128" height="128" viewBox="0 0 128 128" className="-rotate-90">
              <circle cx="64" cy="64" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
              <circle
                cx="64"
                cy="64"
                r={R}
                fill="none"
                stroke="url(#genGrad)"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C - (C * progress) / 100}
              />
              <defs>
                <linearGradient id="genGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#22d3ee" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 grid place-items-center">
              <span className="font-display text-[22px] font-bold tabular-nums">
                {Math.round(progress)}%
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={stepIdx}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="font-display text-[16px] font-semibold text-white/90"
          >
            {STEPS[stepIdx]}
          </motion.div>
        </AnimatePresence>
        <p className="mt-1.5 text-[12px] text-white/35">
          Neural engine is rendering your video
        </p>
      </div>
    </div>
  );
}

/* ================= RESULT ================= */
export function ResultView({
  generation,
  isPremium,
  onNew,
  onUpsell,
}: {
  generation: ClientGeneration;
  isPremium: boolean;
  onNew: () => void;
  onUpsell: () => void;
}) {
  return (
    <div className="space-y-5 pt-2">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 220, damping: 24 }}
        className="rounded-[26px] bg-gradient-to-br from-violet-500/60 via-white/10 to-cyan-400/60 p-[1.5px]"
      >
        <div className="relative overflow-hidden rounded-[25px] bg-black">
          {generation.videoUrl ? (
            <video
              src={generation.videoUrl}
              poster={generation.poster ?? undefined}
              controls
              autoPlay
              loop
              playsInline
              className="aspect-video w-full object-cover"
            />
          ) : (
            <div className="grid aspect-video w-full place-items-center text-white/40">
              Video unavailable
            </div>
          )}
          <div className="absolute left-3 top-3 flex gap-2">
            <Chip>
              <Clock size={10} /> {generation.durationSeconds}s
            </Chip>
            {generation.kind === "trial" ? (
              <Chip className="border-white/15">TRIAL RENDER</Chip>
            ) : (
              <Chip className="border-amber-300/30 text-amber-300">
                <Crown size={10} /> PREMIUM
              </Chip>
            )}
          </div>
        </div>
      </motion.div>

      <div>
        <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">
          Prompt
        </div>
        <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-white/70">
          {generation.prompt}
        </p>
      </div>

      <div className="flex gap-3">
        <a
          href={generation.videoUrl ?? "#"}
          target="_blank"
          rel="noreferrer"
          className="glass flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-[13.5px] font-semibold text-white/85"
        >
          <Download size={15} /> Save
        </a>
        <button
          onClick={() => {
            haptic("light");
            onNew();
          }}
          className="btn-primary flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-[13.5px] font-bold text-white"
        >
          <RotateCcw size={15} /> New video
        </button>
      </div>

      {!isPremium && (
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={onUpsell}
          className="relative w-full overflow-hidden rounded-3xl border border-amber-300/20 bg-gradient-to-r from-amber-400/12 via-orange-500/10 to-violet-500/12 p-4 text-left"
        >
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-500/30">
              <Crown size={19} />
            </div>
            <div className="flex-1">
              <div className="font-display text-[14.5px] font-bold text-amber-200">
                Go Premium
              </div>
              <div className="text-[11.5px] leading-snug text-white/50">
                Your own prompts · 1-minute videos · unlimited renders
              </div>
            </div>
            <ChevronDown size={16} className="-rotate-90 text-amber-300/70" />
          </div>
        </motion.button>
      )}
    </div>
  );
}

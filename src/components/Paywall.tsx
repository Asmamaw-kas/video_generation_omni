"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  Bell,
  Building2,
  Check,
  ChevronLeft,
  Copy,
  Crown,
  Hourglass,
  ImagePlus,
  Infinity as InfinityIcon,
  Loader2,
  PencilLine,
  Send,
  ShieldCheck,
  Smartphone,
  Timer,
  Zap,
} from "lucide-react";
import type { ClientConfig } from "@/lib/client";
import { apiFetch, copyText, haptic } from "@/lib/client";
import { Spinner } from "./bits";

type Notify = (msg: string, icon?: "info" | "lock" | "check") => void;

/* ================= PAYWALL ================= */
export function PaywallView({
  config,
  onBack,
  onSubmitted,
  notify,
}: {
  config: ClientConfig;
  onBack: () => void;
  onSubmitted: () => void;
  notify: Notify;
}) {
  const [method, setMethod] = useState<"telebirr" | "cbe">("telebirr");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const payTo = method === "telebirr" ? config.telebirr : config.cbe;
  const payLabel = method === "telebirr" ? "Telebirr number" : "CBE account";

  function pickFile(f: File | null) {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      notify("Please choose an image file", "info");
      return;
    }
    if (f.size > 6 * 1024 * 1024) {
      notify("Image is too large (max 6 MB)", "info");
      return;
    }
    setFile(f);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(f);
    });
  }

  async function submit() {
    if (!file || submitting) return;
    setSubmitting(true);
    haptic("medium");
    try {
      const form = new FormData();
      form.append("method", method);
      form.append("screenshot", file);
      const res = await apiFetch("/api/payments", { method: "POST", body: form });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "failed");
      onSubmitted();
    } catch {
      notify("Upload failed — please try again", "info");
      setSubmitting(false);
    }
  }

  const features = [
    { icon: PencilLine, text: "Write your own prompts" },
    { icon: Timer, text: "1-minute cinematic videos" },
    { icon: InfinityIcon, text: "Unlimited generations" },
    { icon: Zap, text: "Priority rendering queue" },
  ];

  return (
    <div className="space-y-5 pt-1">
      <button
        onClick={onBack}
        className="flex items-center gap-1 text-[12.5px] font-medium text-white/50"
      >
        <ChevronLeft size={15} /> Back
      </button>

      {/* header */}
      <div className="flex flex-col items-center pt-1 text-center">
        <div className="pulse-ring relative mb-5 grid h-[74px] w-[74px] place-items-center rounded-full bg-gradient-to-br from-amber-400 to-orange-500 shadow-2xl shadow-orange-500/40">
          <Crown size={30} color="#fff" strokeWidth={2.2} />
        </div>
        <h2 className="font-display text-[26px] font-bold tracking-tight">
          VideoAI <span className="text-gradient">Premium</span>
        </h2>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="font-display text-[34px] font-bold text-amber-300">{config.price}</span>
          <span className="text-[13px] font-semibold text-white/50">ETB / month</span>
        </div>
      </div>

      {/* features */}
      <div className="glass space-y-3 rounded-3xl p-4">
        {features.map((f) => (
          <div key={f.text} className="flex items-center gap-3">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-violet-500/15 text-violet-300">
              <f.icon size={15} />
            </div>
            <span className="text-[13.5px] font-medium text-white/85">{f.text}</span>
            <Check size={14} className="ml-auto text-emerald-400" />
          </div>
        ))}
      </div>

      {/* method tabs */}
      <div>
        <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">
          Pay with
        </div>
        <div className="glass grid grid-cols-2 gap-1 rounded-2xl p-1">
          {(
            [
              { id: "telebirr", label: "Telebirr", icon: Smartphone },
              { id: "cbe", label: "CBE Bank", icon: Building2 },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => {
                haptic("light");
                setMethod(m.id);
              }}
              className={`flex items-center justify-center gap-2 rounded-xl py-3 text-[13px] font-semibold transition ${
                method === m.id
                  ? "bg-gradient-to-r from-violet-500/30 to-cyan-500/25 text-white shadow-inner"
                  : "text-white/45"
              }`}
            >
              <m.icon size={15} />
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* payment destination */}
      <div className="glass space-y-3 rounded-3xl p-4">
        <div className="text-[11px] text-white/45">
          Send <b className="text-amber-300">{config.price} ETB</b> to this {payLabel}:
        </div>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5">
          <span className="font-mono text-[17px] font-bold tracking-wide text-white">
            {payTo}
          </span>
          <button
            onClick={async () => {
              const ok = await copyText(payTo.replace(/\s/g, ""));
              haptic("light");
              notify(ok ? "Copied to clipboard" : "Copy failed", ok ? "check" : "info");
            }}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/8 text-white/70"
          >
            <Copy size={15} />
          </button>
        </div>
        {method === "cbe" && (
          <div className="text-[11.5px] text-white/45">
            Account name: <span className="font-semibold text-white/70">{config.cbeName}</span>
          </div>
        )}
        <ol className="space-y-1.5 pt-1 text-[11.5px] leading-relaxed text-white/45">
          <li>1. Transfer {config.price} ETB via {method === "telebirr" ? "Telebirr" : "CBE mobile / internet banking"}</li>
          <li>2. Take a screenshot of the confirmation</li>
          <li>3. Upload it below — we verify it manually</li>
        </ol>
      </div>

      {/* upload */}
      <div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />
        {preview ? (
          <button
            onClick={() => inputRef.current?.click()}
            className="relative block w-full overflow-hidden rounded-3xl border border-white/12"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Payment screenshot" className="max-h-56 w-full object-cover" />
            <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-3 py-1 text-[10.5px] font-semibold text-white/85 backdrop-blur">
              Tap to change
            </span>
          </button>
        ) : (
          <button
            onClick={() => inputRef.current?.click()}
            className="flex w-full flex-col items-center gap-2.5 rounded-3xl border border-dashed border-white/20 bg-white/[0.03] py-9 text-white/50"
          >
            <ImagePlus size={26} strokeWidth={1.6} />
            <span className="text-[12.5px] font-medium">Upload payment screenshot</span>
          </button>
        )}
      </div>

      <motion.button
        whileTap={{ scale: 0.97 }}
        disabled={!file || submitting}
        onClick={submit}
        className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[15px] font-bold text-white ${
          !file || submitting ? "cursor-not-allowed bg-white/10" : "btn-amber"
        }`}
      >
        {submitting ? <Spinner size={17} /> : <Send size={16} strokeWidth={2.3} />}
        {submitting ? "Sending for review..." : "Submit screenshot"}
      </motion.button>

      <div className="flex items-center justify-center gap-1.5 pb-2 text-[11px] text-white/35">
        <ShieldCheck size={12} />
        Manual review · usually under 15 minutes · we notify you on Telegram
      </div>
    </div>
  );
}

/* ================= PENDING ================= */
export function PendingView({ onCheckNow }: { onCheckNow: () => void }) {
  return (
    <div className="flex flex-col items-center space-y-7 pt-14 text-center">
      <div className="pulse-ring relative grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-violet-500/25 to-cyan-500/25">
        <Hourglass size={34} className="text-violet-300" strokeWidth={1.8} />
      </div>

      <div>
        <h2 className="font-display text-[22px] font-bold tracking-tight">
          Verifying your payment
        </h2>
        <p className="mx-auto mt-2 max-w-[270px] text-[13px] leading-relaxed text-white/45">
          Your screenshot was sent to our team. We are checking it right now and will notify you
          on Telegram the moment it is approved.
        </p>
      </div>

      <div className="glass w-full space-y-4 rounded-3xl p-5 text-left">
        <div className="flex items-center gap-3">
          <div className="grid h-7 w-7 place-items-center rounded-full bg-emerald-400/15 text-emerald-400">
            <Check size={13} strokeWidth={3} />
          </div>
          <span className="text-[13px] font-medium text-white/85">Screenshot received</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="grid h-7 w-7 place-items-center rounded-full bg-violet-400/15 text-violet-300">
            <Loader2 size={13} className="animate-spin-slow" />
          </div>
          <span className="text-[13px] font-medium text-white/85">Manual review in progress</span>
        </div>
        <div className="flex items-center gap-3 opacity-50">
          <div className="grid h-7 w-7 place-items-center rounded-full bg-white/8 text-white/60">
            <Bell size={13} />
          </div>
          <span className="text-[13px] font-medium text-white/70">Telegram notification</span>
        </div>
      </div>

      <button
        onClick={onCheckNow}
        className="text-[12px] font-medium text-white/40 underline underline-offset-4"
      >
        Check status now
      </button>

      <p className="text-[11px] text-white/30">
        You can close the app — the bot will message you.
      </p>
    </div>
  );
}

/* ================= APPROVED ================= */
export function ApprovedView({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="flex flex-col items-center space-y-7 pt-16 text-center">
      <motion.div
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="pulse-ring relative grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 shadow-2xl shadow-emerald-500/40"
      >
        <BadgeCheck size={38} color="#fff" strokeWidth={2.2} />
      </motion.div>

      <div>
        <h2 className="font-display text-[24px] font-bold tracking-tight">
          Premium <span className="text-gradient">unlocked</span>
        </h2>
        <p className="mx-auto mt-2 max-w-[270px] text-[13px] leading-relaxed text-white/45">
          Your payment was approved. Custom prompts, 1-minute videos and unlimited renders are
          now active.
        </p>
      </div>

      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={onContinue}
        className="btn-primary flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[15px] font-bold text-white"
      >
        <Crown size={17} /> Start creating
      </motion.button>
    </div>
  );
}

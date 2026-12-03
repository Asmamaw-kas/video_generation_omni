"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { Clapperboard } from "lucide-react";
import {
  apiFetch,
  hapticNotify,
  useAuth,
  type ClientGeneration,
} from "@/lib/client";
import { Logo, PlanBadge, Screen, ToastHost, useToasts } from "@/components/bits";
import { GeneratingView, GeneratorHome, ResultView } from "@/components/Generator";
import { ApprovedView, PaywallView, PendingView } from "@/components/Paywall";

type View = "home" | "generating" | "result" | "paywall" | "pending" | "approved";

export default function Page() {
  const { data, error, refresh } = useAuth();
  const { toasts, push } = useToasts();
  const [view, setView] = useState<View>("home");
  const [result, setResult] = useState<ClientGeneration | null>(null);
  const [booted, setBooted] = useState(false);

  const pendingGen = useRef<ClientGeneration | null>(null);
  const genError = useRef<string | null>(null);
  const checkRef = useRef<(() => Promise<void>) | null>(null);

  /* ------- initial routing once auth resolves ------- */
  useEffect(() => {
    if (!data || booted) return;
    setBooted(true);
    if (data.latestPayment?.status === "pending" && !data.user.isPremium) {
      setView("pending");
    }
  }, [data, booted]);

  /* ------- generation flow ------- */
  const handleGenerate = useCallback(
    async (prompt: string, duration: number) => {
      pendingGen.current = null;
      genError.current = null;
      setView("generating");
      try {
        const res = await apiFetch("/api/generations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, duration }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          genError.current = json.error ?? "FAILED";
        } else {
          pendingGen.current = json.generation as ClientGeneration;
          refresh();
        }
      } catch {
        genError.current = "NETWORK";
      }
    },
    [refresh]
  );

  const handleGeneratingDone = useCallback(async () => {
    const start = Date.now();
    while (!pendingGen.current && !genError.current && Date.now() - start < 12000) {
      await new Promise((r) => setTimeout(r, 250));
    }
    if (pendingGen.current) {
      setResult(pendingGen.current);
      hapticNotify("success");
      setView("result");
      return;
    }
    const err = genError.current;
    if (err === "TRIAL_EXHAUSTED") {
      push("Your free render is used — go Premium to continue", "lock");
      setView("paywall");
    } else if (err === "PROMPT_LOCKED") {
      push("Custom prompts are a Premium feature", "lock");
      setView("home");
    } else if (err === "DURATION_LOCKED") {
      push("1-minute videos are Premium only", "lock");
      setView("home");
    } else {
      push("Generation failed — please try again", "info");
      setView("home");
    }
  }, [push]);

  /* ------- payment status polling ------- */
  useEffect(() => {
    if (view !== "pending") return;
    let stopped = false;

    const check = async () => {
      try {
        const res = await apiFetch("/api/payments/status");
        if (!res.ok) return;
        const j = await res.json();
        if (stopped) return;
        if (j.isPremium) {
          await refresh();
          hapticNotify("success");
          setView("approved");
        } else if (j.latestPayment?.status === "rejected") {
          await refresh();
          push("Payment rejected — please submit a clearer screenshot", "info");
          setView("paywall");
        }
      } catch {
        /* keep polling */
      }
    };
    checkRef.current = check;
    const t = setInterval(check, 5000);
    return () => {
      stopped = true;
      clearInterval(t);
    };
  }, [view, refresh, push]);

  /* ------- splash / error ------- */
  if (!data) {
    return (
      <div className="relative grid min-h-dvh place-items-center">
        <div className="aurora" />
        <div className="grain" />
        <div className="relative z-10 flex flex-col items-center gap-6">
          <div className="pulse-ring relative grid h-20 w-20 place-items-center rounded-3xl bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 shadow-2xl shadow-violet-600/50">
            <Clapperboard size={32} color="#fff" strokeWidth={2.1} />
          </div>
          <div className="text-center">
            <div className="font-display text-[26px] font-bold tracking-tight">
              Video<span className="text-gradient">AI</span>
            </div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-white/35">
              AI Video Studio
            </div>
          </div>
          {error ? (
            <button
              onClick={() => refresh()}
              className="glass rounded-2xl px-5 py-2.5 text-[12.5px] font-medium text-white/70"
            >
              {error} · Tap to retry
            </button>
          ) : (
            <div className="h-1 w-40 overflow-hidden rounded-full bg-white/10">
              <div className="shimmer h-full w-full" />
            </div>
          )}
        </div>
      </div>
    );
  }

  const { user, config, generations } = data;
  const showHeader = view === "home" || view === "result";

  return (
    <div className="relative min-h-dvh">
      <div className="aurora" />
      <div className="grain" />

      <div className="relative z-10 mx-auto w-full max-w-[430px] px-5 pb-12">
        {showHeader && (
          <header className="flex items-center justify-between py-4">
            <Logo />
            <div className="flex items-center gap-2.5">
              <PlanBadge premium={user.isPremium} />
              <div className="grid h-9 w-9 place-items-center rounded-full border border-white/12 bg-gradient-to-br from-white/12 to-white/4 text-[13px] font-bold text-white/80">
                {(user.firstName ?? "U").slice(0, 1).toUpperCase()}
              </div>
            </div>
          </header>
        )}

        <AnimatePresence mode="wait">
          {view === "home" && (
            <Screen k="home">
              <GeneratorHome
                user={user}
                config={config}
                generations={generations}
                onGenerate={handleGenerate}
                onUpsell={() => setView("paywall")}
                onOpenGeneration={(g) => {
                  setResult(g);
                  setView("result");
                }}
                notify={push}
              />
            </Screen>
          )}

          {view === "generating" && (
            <Screen k="generating">
              <GeneratingView onDone={handleGeneratingDone} />
            </Screen>
          )}

          {view === "result" && result && (
            <Screen k="result">
              <ResultView
                generation={result}
                isPremium={user.isPremium}
                onNew={() => setView("home")}
                onUpsell={() => setView("paywall")}
              />
            </Screen>
          )}

          {view === "paywall" && (
            <Screen k="paywall">
              <PaywallView
                config={config}
                onBack={() => setView("home")}
                onSubmitted={() => {
                  refresh();
                  setView("pending");
                }}
                notify={push}
              />
            </Screen>
          )}

          {view === "pending" && (
            <Screen k="pending">
              <PendingView onCheckNow={() => checkRef.current?.()} />
            </Screen>
          )}

          {view === "approved" && (
            <Screen k="approved">
              <ApprovedView
                onContinue={() => {
                  refresh();
                  setView("home");
                }}
              />
            </Screen>
          )}
        </AnimatePresence>

        <footer className="pt-8 text-center text-[10px] font-medium uppercase tracking-[0.24em] text-white/20">
          Powered by VideoAI Neural Engine
        </footer>
      </div>

      <ToastHost toasts={toasts} />
    </div>
  );
}

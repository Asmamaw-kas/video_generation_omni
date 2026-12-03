"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Check,
  Clock,
  Inbox,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { Logo, Spinner } from "@/components/bits";

type AdminPayment = {
  id: number;
  method: string;
  amount: string;
  plan: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  reviewedAt: string | null;
  deliveredToAdmin: boolean;
  screenshotData: string | null;
  user: {
    id: number;
    telegramId: number;
    username: string | null;
    firstName: string | null;
    lastName: string | null;
    isPremium: boolean;
  } | null;
};

export default function AdminPage() {
  const [secret, setSecret] = useState("");
  const [authed, setAuthed] = useState(false);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async (s: string) => {
    if (!s) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/payments?secret=${encodeURIComponent(s)}`);
      if (res.status === 401) {
        setError("Wrong admin secret");
        setAuthed(false);
        return;
      }
      const json = await res.json();
      setPayments(json.payments ?? []);
      setAuthed(true);
      setError("");
      try {
        localStorage.setItem("vai_admin_secret", s);
      } catch {
        /* noop */
      }
    } catch {
      setError("Failed to load payments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const s = localStorage.getItem("vai_admin_secret");
      if (s) {
        setSecret(s);
        load(s);
      }
    } catch {
      /* noop */
    }
  }, [load]);

  useEffect(() => {
    if (!authed) return;
    const t = setInterval(() => load(secret), 8000);
    return () => clearInterval(t);
  }, [authed, secret, load]);

  async function review(id: number, action: "approve" | "reject") {
    setBusyId(id);
    try {
      await fetch("/api/admin/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret, paymentId: id, action }),
      });
      await load(secret);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="relative min-h-dvh">
      <div className="aurora" />
      <div className="grain" />
      <div className="relative z-10 mx-auto w-full max-w-[430px] px-5 pb-12">
        <header className="flex items-center justify-between py-4">
          <Logo />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/60">
            <ShieldCheck size={12} /> Admin
          </span>
        </header>

        {!authed ? (
          <div className="pt-10">
            <div className="glass rounded-3xl p-6">
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-violet-500/15 text-violet-300">
                <KeyRound size={20} />
              </div>
              <h1 className="font-display text-[20px] font-bold">Payment review</h1>
              <p className="mt-1 text-[12.5px] text-white/45">
                Enter the admin secret to review payment screenshots. Screenshots are also sent to
                the admin Telegram chat with Approve / Reject buttons.
              </p>
              <input
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && load(secret)}
                placeholder="Admin secret"
                className="mt-5 w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 text-[14px] outline-none placeholder:text-white/25 focus:border-violet-400/50"
              />
              {error && <p className="mt-2 text-[12px] text-rose-400">{error}</p>}
              <button
                onClick={() => load(secret)}
                disabled={loading}
                className="btn-primary mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[14px] font-bold text-white"
              >
                {loading ? <Spinner size={15} /> : <ShieldCheck size={15} />}
                Open dashboard
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-[18px] font-bold">
                Payments{" "}
                <span className="text-white/35">
                  ({payments.filter((p) => p.status === "pending").length} pending)
                </span>
              </h1>
              <button
                onClick={() => load(secret)}
                className="grid h-9 w-9 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/60"
              >
                <RefreshCw size={14} className={loading ? "animate-spin-slow" : ""} />
              </button>
            </div>

            {payments.length === 0 && (
              <div className="glass flex flex-col items-center gap-3 rounded-3xl py-14 text-white/35">
                <Inbox size={26} strokeWidth={1.6} />
                <span className="text-[12.5px]">No payment screenshots yet</span>
              </div>
            )}

            {payments.map((p) => {
              const name =
                [p.user?.firstName, p.user?.lastName].filter(Boolean).join(" ") || "Unknown";
              return (
                <div key={p.id} className="glass overflow-hidden rounded-3xl">
                  {p.screenshotData && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.screenshotData}
                      alt="Payment screenshot"
                      className="max-h-72 w-full object-cover object-top"
                    />
                  )}
                  <div className="space-y-3 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[14.5px] font-bold">{name}</div>
                        <div className="text-[11.5px] text-white/45">
                          {p.user?.username ? `@${p.user.username} · ` : ""}ID {p.user?.telegramId}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${
                          p.status === "pending"
                            ? "bg-amber-400/15 text-amber-300"
                            : p.status === "approved"
                              ? "bg-emerald-400/15 text-emerald-300"
                              : "bg-rose-400/15 text-rose-300"
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 text-[11px] text-white/55">
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/6 px-2.5 py-1">
                        {p.method === "cbe" ? <Building2 size={11} /> : <Smartphone size={11} />}
                        {p.method === "cbe" ? "CBE" : "Telebirr"}
                      </span>
                      <span className="rounded-full bg-white/6 px-2.5 py-1 font-bold text-amber-200">
                        {p.amount} ETB
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/6 px-2.5 py-1">
                        <Clock size={11} />
                        {new Date(p.createdAt).toLocaleString()}
                      </span>
                    </div>

                    {p.status === "pending" && (
                      <div className="flex gap-2.5 pt-1">
                        <button
                          disabled={busyId === p.id}
                          onClick={() => review(p.id, "approve")}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 py-2.5 text-[13px] font-bold text-white disabled:opacity-40"
                        >
                          {busyId === p.id ? <Spinner size={13} /> : <Check size={14} strokeWidth={3} />}
                          Approve
                        </button>
                        <button
                          disabled={busyId === p.id}
                          onClick={() => review(p.id, "reject")}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-500/90 py-2.5 text-[13px] font-bold text-white disabled:opacity-40"
                        >
                          <X size={14} strokeWidth={3} />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

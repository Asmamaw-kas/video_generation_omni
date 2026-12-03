"use client";

import { useCallback, useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        ready?: () => void;
        expand?: () => void;
        setHeaderColor?: (c: string) => void;
        setBackgroundColor?: (c: string) => void;
        initData?: string;
        initDataUnsafe?: { user?: { id: number; first_name?: string; username?: string } };
        HapticFeedback?: {
          impactOccurred?: (style: string) => void;
          notificationOccurred?: (type: string) => void;
        };
        openTelegramLink?: (url: string) => void;
        close?: () => void;
      };
    };
  }
}

export type ClientUser = {
  id: number;
  telegramId: number;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  photoUrl: string | null;
  trialUsed: boolean;
  isPremium: boolean;
};

export type ClientGeneration = {
  id: number;
  prompt: string;
  durationSeconds: number;
  kind: string;
  createdAt: string;
  videoUrl: string | null;
  poster: string | null;
  title: string | null;
};

export type ClientPayment = {
  id: number;
  status: "pending" | "approved" | "rejected";
  method: string;
  amount: string;
} | null;

export type ClientConfig = {
  defaultPrompt: string;
  trialDuration: number;
  premiumDuration: number;
  price: string;
  telebirr: string;
  cbe: string;
  cbeName: string;
};

export type AuthData = {
  user: ClientUser;
  demo: boolean;
  generations: ClientGeneration[];
  latestPayment: ClientPayment;
  config: ClientConfig;
};

export function tg() {
  if (typeof window === "undefined") return undefined;
  return window.Telegram?.WebApp;
}

export function haptic(style: "light" | "medium" | "heavy" = "medium") {
  try {
    tg()?.HapticFeedback?.impactOccurred?.(style);
  } catch {
    /* noop */
  }
}

export function hapticNotify(type: "success" | "error" | "warning") {
  try {
    tg()?.HapticFeedback?.notificationOccurred?.(type);
  } catch {
    /* noop */
  }
}

export function initData(): string {
  return tg()?.initData ?? "";
}

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  headers.set("x-telegram-init-data", initData());
  return fetch(path, { ...init, headers });
}

export function useAuth() {
  const [data, setData] = useState<AuthData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch("/api/auth", { method: "POST" });
      if (!res.ok) throw new Error("auth failed");
      const json = (await res.json()) as AuthData;
      setData(json);
      setError(null);
    } catch {
      setError("Could not connect. Pull to retry.");
    }
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const w = tg();
    try {
      w?.ready?.();
      w?.expand?.();
      w?.setHeaderColor?.("#05050a");
      w?.setBackgroundColor?.("#05050a");
    } catch {
      /* noop */
    }
    load();
  }, [load]);

  return { data, error, refresh: load };
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}

export const DEFAULT_PROMPT =
`Video prompt: "The Apple Audition" — 16 seconds, 16:9

Create a photorealistic promo for an AI video creator in a rural Ethiopian courtyard at dusk. Warm doorway light falls across a mud wall, a low stool, and a charcoal drawing of an apple. Animals stand upright and gesture like people but retain their natural anatomy. No humans.

Eight locked-off shots, 2s each, quick leftward slide edits:

0–2s Hyena (woven hat, white netela) points at the charcoal apple: "እንደኔ ቢናገርስ?"
2–4s Gorilla (white kuta) holds palm beside drawing: "ቀይ ይሁን!" Red spreads through the outline.
4–6s Leopard (white wrap) beckons: "ወዲህ ና!" Apple pops free and lands on the stool.
6–8s Second hyena leans over the apple, sniffs: "አንዴ ልቅመሰው?"
8–10s Apple rolls away, raises its leaf like a stop sign: "ቅረጹኝ."`;

export const TRIAL_DURATION = 30;
export const PREMIUM_DURATION = 60;

export const PREMIUM_PRICE_ETB =
  process.env.PREMIUM_PRICE_ETB ?? process.env.NEXT_PUBLIC_PREMIUM_PRICE_ETB ?? "199";

export const TELEBIRR_NUMBER =
  process.env.TELEBIRR_NUMBER ?? process.env.NEXT_PUBLIC_TELEBIRR_NUMBER ?? "0911 234 567";

export const CBE_ACCOUNT =
  process.env.CBE_ACCOUNT ?? process.env.NEXT_PUBLIC_CBE_ACCOUNT ?? "1000 1234 5678";

export const CBE_ACCOUNT_NAME =
  process.env.CBE_ACCOUNT_NAME ??
  process.env.NEXT_PUBLIC_CBE_ACCOUNT_NAME ??
  "VideoAI Technologies PLC";

export const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? "";
export const ADMIN_CHAT_ID = process.env.ADMIN_TELEGRAM_CHAT_ID ?? "";
export const WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET ?? "";
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "";
export const ADMIN_SECRET = process.env.ADMIN_SECRET ?? "admin1234";

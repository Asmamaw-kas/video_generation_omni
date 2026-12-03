import crypto from "crypto";
import { ADMIN_CHAT_ID, APP_URL, BOT_TOKEN } from "./config";

export type TgUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
};

/** Validate Telegram Mini App initData (falls back to lenient parsing when no bot token is set, for local dev). */
export function validateInitData(initData: string): { ok: boolean; user?: TgUser } {
  try {
    const params = new URLSearchParams(initData);
    if (!BOT_TOKEN) {
      const raw = params.get("user");
      return { ok: !!raw, user: raw ? (JSON.parse(raw) as TgUser) : undefined };
    }
    const hash = params.get("hash") ?? "";
    params.delete("hash");
    const dataCheck = [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join("\n");
    const secret = crypto.createHmac("sha256", "WebAppData").update(BOT_TOKEN).digest();
    const computed = crypto.createHmac("sha256", secret).update(dataCheck).digest("hex");
    if (computed !== hash) return { ok: false };
    const raw = params.get("user");
    return { ok: !!raw, user: raw ? (JSON.parse(raw) as TgUser) : undefined };
  } catch {
    return { ok: false };
  }
}

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function tgApi<T = unknown>(method: string, body: BodyInit | Record<string, unknown>, isForm = false): Promise<T | null> {
  if (!BOT_TOKEN) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
      method: "POST",
      body: isForm ? (body as BodyInit) : JSON.stringify(body),
      headers: isForm ? undefined : { "Content-Type": "application/json" },
    });
    const json = (await res.json().catch(() => null)) as { ok?: boolean; result?: T; description?: string } | null;
    if (!json?.ok) {
      console.error(`[telegram] ${method} failed:`, json?.description ?? json);
      return null;
    }
    return json.result as T;
  } catch (e) {
    console.error(`[telegram] ${method} error:`, e);
    return null;
  }
}

/** Send the payment screenshot to the admin chat with Approve / Reject inline buttons. Returns message_id. */
export async function sendAdminPaymentPhoto(opts: {
  buffer: Buffer;
  mime: string;
  caption: string;
  paymentId: number;
}): Promise<number | null> {
  if (!BOT_TOKEN || !ADMIN_CHAT_ID) {
    console.warn("[telegram] BOT_TOKEN or ADMIN_CHAT_ID missing — screenshot not delivered to admin chat");
    return null;
  }
  const form = new FormData();
  form.append("chat_id", ADMIN_CHAT_ID);
  form.append("photo", new Blob([new Uint8Array(opts.buffer)], { type: opts.mime }), "screenshot.jpg");
  form.append("caption", opts.caption);
  form.append("parse_mode", "HTML");
  form.append(
    "reply_markup",
    JSON.stringify({
      inline_keyboard: [
        [
          { text: "Approve", callback_data: `pay:approve:${opts.paymentId}` },
          { text: "Reject", callback_data: `pay:reject:${opts.paymentId}` },
        ],
      ],
    })
  );
  const result = await tgApi<{ message_id: number }>("sendPhoto", form, true);
  return result?.message_id ?? null;
}

export async function sendUserMessage(
  chatId: number,
  html: string,
  withAppButton = false
): Promise<void> {
  const reply_markup = withAppButton && APP_URL
    ? { inline_keyboard: [[{ text: "Open VideoAI Studio", web_app: { url: APP_URL } }]] }
    : undefined;
  await tgApi("sendMessage", {
    chat_id: chatId,
    text: html,
    parse_mode: "HTML",
    ...(reply_markup ? { reply_markup } : {}),
  });
}

export async function answerCallback(id: string, text: string): Promise<void> {
  await tgApi("answerCallbackQuery", { callback_query_id: id, text });
}

export async function updateAdminCaption(
  messageId: number,
  caption: string
): Promise<void> {
  if (!BOT_TOKEN || !ADMIN_CHAT_ID) return;
  await tgApi("editMessageCaption", {
    chat_id: ADMIN_CHAT_ID,
    message_id: messageId,
    caption,
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [] },
  });
}

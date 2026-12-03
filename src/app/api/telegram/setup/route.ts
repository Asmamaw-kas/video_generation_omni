import { NextResponse } from "next/server";
import { APP_URL, BOT_TOKEN, WEBHOOK_SECRET } from "@/lib/config";

export const dynamic = "force-dynamic";

/**
 * GET /api/telegram/setup?secret=YOUR_WEBHOOK_SECRET
 * Registers the bot webhook with Telegram. Call once after deploying.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");

  if (!BOT_TOKEN) {
    return NextResponse.json({ ok: false, error: "TELEGRAM_BOT_TOKEN is not set" }, { status: 400 });
  }
  if (!APP_URL) {
    return NextResponse.json({ ok: false, error: "NEXT_PUBLIC_APP_URL is not set" }, { status: 400 });
  }
  if (WEBHOOK_SECRET && secret !== WEBHOOK_SECRET) {
    return NextResponse.json({ ok: false, error: "Invalid secret" }, { status: 401 });
  }

  const webhookUrl = `${APP_URL}/api/telegram/webhook`;
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/setWebhook`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: webhookUrl,
      allowed_updates: ["message", "callback_query"],
      ...(WEBHOOK_SECRET ? { secret_token: WEBHOOK_SECRET } : {}),
    }),
  });
  const json = await res.json().catch(() => null);

  return NextResponse.json({ webhookUrl, telegram: json });
}

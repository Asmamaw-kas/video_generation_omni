import { NextResponse } from "next/server";
import { ADMIN_CHAT_ID, WEBHOOK_SECRET } from "@/lib/config";
import { reviewPayment } from "@/lib/payments";
import { answerCallback, sendUserMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";

type TgCallbackQuery = {
  id: string;
  data?: string;
  from?: { username?: string; first_name?: string };
  message?: { chat?: { id?: number } };
};

type TgUpdate = {
  callback_query?: TgCallbackQuery;
  message?: { text?: string; chat?: { id: number }; from?: { first_name?: string } };
};

export async function POST(req: Request) {
  if (WEBHOOK_SECRET) {
    const header = req.headers.get("x-telegram-bot-api-secret-token");
    if (header !== WEBHOOK_SECRET) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
  }

  const update = (await req.json().catch(() => null)) as TgUpdate | null;
  if (!update) return NextResponse.json({ ok: true });

  // --- Admin pressed Approve / Reject under a payment screenshot ---
  const cq = update.callback_query;
  if (cq?.data?.startsWith("pay:")) {
    const [, actionRaw, idRaw] = cq.data.split(":");
    const paymentId = Number(idRaw);
    const action = actionRaw === "approve" ? "approve" : "reject";
    const reviewer = cq.from?.username
      ? `@${cq.from.username}`
      : cq.from?.first_name ?? "admin";

    // Only the configured admin chat may review
    if (ADMIN_CHAT_ID && String(cq.message?.chat?.id ?? "") !== String(ADMIN_CHAT_ID)) {
      await answerCallback(cq.id, "You are not authorized to review payments.");
      return NextResponse.json({ ok: true });
    }

    const result = await reviewPayment(paymentId, action, reviewer);
    if (!result.ok) {
      await answerCallback(cq.id, result.error);
    } else if (result.already) {
      await answerCallback(cq.id, "This payment was already reviewed.");
    } else {
      await answerCallback(
        cq.id,
        action === "approve"
          ? "Approved — premium unlocked, user notified."
          : "Rejected — user notified."
      );
    }
    return NextResponse.json({ ok: true });
  }

  // --- /start: greet and give the Mini App button ---
  const msg = update.message;
  if (msg?.text?.startsWith("/start") && msg.chat?.id) {
    await sendUserMessage(
      msg.chat.id,
      [
        "<b>Welcome to Gemini Omni 1.2</b>",
        "",
        "Turn a sentence into a cinematic video in seconds.",
        "Your first 30-second render is free. Go Premium for custom prompts, 60-second videos and unlimited renders.",
      ].join("\n"),
      true
    );
  }

  return NextResponse.json({ ok: true });
}

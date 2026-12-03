import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { getAuthUser } from "@/lib/auth";
import { PREMIUM_PRICE_ETB } from "@/lib/config";
import { paymentCaption } from "@/lib/payments";
import { sendAdminPaymentPhoto } from "@/lib/telegram";

const MAX_BYTES = 6 * 1024 * 1024;

export async function POST(req: Request) {
  const auth = await getAuthUser(req);
  if (!auth) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { user } = auth;

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });

  const method = String(form.get("method") ?? "telebirr");
  if (!["telebirr", "cbe"].includes(method)) {
    return NextResponse.json({ error: "INVALID_METHOD" }, { status: 400 });
  }

  const file = form.get("screenshot");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "SCREENSHOT_REQUIRED" }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "NOT_AN_IMAGE" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "FILE_TOO_LARGE" }, { status: 400 });
  }

  // Only one pending payment at a time
  const [pending] = await db
    .select()
    .from(payments)
    .where(and(eq(payments.userId, user.id), eq(payments.status, "pending")))
    .orderBy(desc(payments.id))
    .limit(1);
  if (pending) {
    return NextResponse.json({
      ok: true,
      alreadyPending: true,
      payment: { id: pending.id, status: pending.status, method: pending.method, amount: pending.amount },
    });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const dataUrl = `data:${file.type};base64,${buffer.toString("base64")}`;

  const [payment] = await db
    .insert(payments)
    .values({
      userId: user.id,
      method,
      amount: PREMIUM_PRICE_ETB,
      plan: "premium",
      status: "pending",
      screenshotData: dataUrl,
    })
    .returning();

  // Deliver the screenshot to the admin's Telegram with user details + review buttons
  const caption = paymentCaption(payment, user);
  const messageId = await sendAdminPaymentPhoto({
    buffer,
    mime: file.type,
    caption,
    paymentId: payment.id,
  });
  if (messageId) {
    await db.update(payments).set({ adminMessageId: messageId }).where(eq(payments.id, payment.id));
  }

  return NextResponse.json({
    ok: true,
    deliveredToAdmin: Boolean(messageId),
    payment: { id: payment.id, status: payment.status, method: payment.method, amount: payment.amount },
  });
}

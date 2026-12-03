import { eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, users, type PaymentRow, type UserRow } from "@/db/schema";
import { esc, sendUserMessage, updateAdminCaption } from "./telegram";
import { PREMIUM_PRICE_ETB } from "./config";

export function paymentCaption(payment: PaymentRow, user: UserRow, statusLine?: string): string {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || "Unknown";
  const method = payment.method === "cbe" ? "CBE Bank Transfer" : "Telebirr";
  const lines = [
    "<b>New payment screenshot</b>",
    "",
    `<b>Name:</b> ${esc(name)}`,
    `<b>Username:</b> ${user.username ? "@" + esc(user.username) : "—"}`,
    `<b>Telegram ID:</b> <code>${user.telegramId}</code>`,
    `<b>Method:</b> ${esc(method)}`,
    `<b>Plan:</b> Premium (1 month)`,
    `<b>Amount:</b> ${esc(payment.amount)} ETB`,
    `<b>Payment ID:</b> #${payment.id}`,
    `<b>Received:</b> ${payment.createdAt.toISOString().replace("T", " ").slice(0, 16)} UTC`,
  ];
  if (statusLine) lines.push("", statusLine);
  return lines.join("\n");
}

export type ReviewResult =
  | { ok: true; payment: PaymentRow; user: UserRow; already: boolean }
  | { ok: false; error: string };

/** Shared approve/reject logic used by the Telegram webhook and the admin panel. */
export async function reviewPayment(
  paymentId: number,
  action: "approve" | "reject",
  reviewer: string
): Promise<ReviewResult> {
  const [payment] = await db.select().from(payments).where(eq(payments.id, paymentId)).limit(1);
  if (!payment) return { ok: false, error: "Payment not found" };

  const [user] = await db.select().from(users).where(eq(users.id, payment.userId)).limit(1);
  if (!user) return { ok: false, error: "User not found" };

  if (payment.status !== "pending") {
    return { ok: true, payment, user, already: true };
  }

  const approved = action === "approve";
  const [updated] = await db
    .update(payments)
    .set({ status: approved ? "approved" : "rejected", reviewedAt: new Date() })
    .where(eq(payments.id, payment.id))
    .returning();

  if (approved) {
    await db
      .update(users)
      .set({ isPremium: true, premiumSince: new Date() })
      .where(eq(users.id, user.id));
  }

  // Update the admin message in Telegram (remove buttons, stamp verdict)
  if (payment.adminMessageId) {
    const stamp = approved
      ? `<b>Status: APPROVED</b> by ${esc(reviewer)}`
      : `<b>Status: REJECTED</b> by ${esc(reviewer)}`;
    await updateAdminCaption(payment.adminMessageId, paymentCaption(updated, user, stamp));
  }

  // Notify the user through the Telegram bot
  if (approved) {
    await sendUserMessage(
      user.telegramId,
      [
        "<b>Payment approved</b>",
        "",
        `Your VideoAI Premium plan is now active (${PREMIUM_PRICE_ETB} ETB / 1 month).`,
        "Custom prompts and 60-second videos are unlocked. Enjoy creating.",
      ].join("\n"),
      true
    );
  } else {
    await sendUserMessage(
      user.telegramId,
      [
        "<b>Payment could not be verified</b>",
        "",
        "We were unable to confirm your screenshot. Please double-check the transfer and submit a clearer screenshot, or contact support.",
      ].join("\n"),
      true
    );
  }

  return { ok: true, payment: updated, user, already: false };
}

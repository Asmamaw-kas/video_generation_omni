import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments, users } from "@/db/schema";
import { ADMIN_SECRET } from "@/lib/config";

export const dynamic = "force-dynamic";

/** Fallback admin feed (the primary review channel is the admin Telegram chat). */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  if (searchParams.get("secret") !== ADMIN_SECRET) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const rows = await db
    .select({ payment: payments, user: users })
    .from(payments)
    .leftJoin(users, eq(payments.userId, users.id))
    .orderBy(desc(payments.id))
    .limit(50);

  return NextResponse.json({
    payments: rows.map(({ payment: p, user: u }) => ({
      id: p.id,
      method: p.method,
      amount: p.amount,
      plan: p.plan,
      status: p.status,
      createdAt: p.createdAt,
      reviewedAt: p.reviewedAt,
      deliveredToAdmin: Boolean(p.adminMessageId),
      screenshotData: p.screenshotData,
      user: u
        ? {
            id: u.id,
            telegramId: u.telegramId,
            username: u.username,
            firstName: u.firstName,
            lastName: u.lastName,
            isPremium: u.isPremium,
          }
        : null,
    })),
  });
}

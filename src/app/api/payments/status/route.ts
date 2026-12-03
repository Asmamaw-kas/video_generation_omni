import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { payments } from "@/db/schema";
import { getAuthUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const auth = await getAuthUser(req);
  if (!auth) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { user } = auth;

  const [latest] = await db
    .select()
    .from(payments)
    .where(eq(payments.userId, user.id))
    .orderBy(desc(payments.id))
    .limit(1);

  return NextResponse.json({
    isPremium: user.isPremium,
    trialUsed: user.trialUsed,
    latestPayment: latest
      ? { id: latest.id, status: latest.status, method: latest.method, amount: latest.amount }
      : null,
  });
}

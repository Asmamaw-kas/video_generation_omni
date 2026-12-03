import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
import { db } from "@/db";
import { generations, payments, videos } from "@/db/schema";
import { getAuthUser } from "@/lib/auth";
import {
  CBE_ACCOUNT,
  CBE_ACCOUNT_NAME,
  DEFAULT_PROMPT,
  PREMIUM_DURATION,
  PREMIUM_PRICE_ETB,
  TELEBIRR_NUMBER,
  TRIAL_DURATION,
} from "@/lib/config";

export async function POST(req: Request) {
  const auth = await getAuthUser(req);
  if (!auth) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const { user, demo } = auth;

  const gens = await db
    .select({ generation: generations, video: videos })
    .from(generations)
    .leftJoin(videos, eq(generations.videoId, videos.id))
    .where(eq(generations.userId, user.id))
    .orderBy(desc(generations.id))
    .limit(12);

  const [latestPayment] = await db
    .select()
    .from(payments)
    .where(eq(payments.userId, user.id))
    .orderBy(desc(payments.id))
    .limit(1);

  return NextResponse.json({
    user: {
      id: user.id,
      telegramId: user.telegramId,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      photoUrl: user.photoUrl,
      trialUsed: user.trialUsed,
      isPremium: user.isPremium,
    },
    demo,
    generations: gens.map(({ generation: g, video: v }) => ({
      id: g.id,
      prompt: g.prompt,
      durationSeconds: g.durationSeconds,
      kind: g.kind,
      createdAt: g.createdAt,
      videoUrl: v?.url ?? null,
      poster: v?.poster ?? null,
      title: v?.title ?? null,
    })),
    latestPayment: latestPayment
      ? { id: latestPayment.id, status: latestPayment.status, method: latestPayment.method, amount: latestPayment.amount }
      : null,
    config: {
      defaultPrompt: DEFAULT_PROMPT,
      trialDuration: TRIAL_DURATION,
      premiumDuration: PREMIUM_DURATION,
      price: PREMIUM_PRICE_ETB,
      telebirr: TELEBIRR_NUMBER,
      cbe: CBE_ACCOUNT,
      cbeName: CBE_ACCOUNT_NAME,
    },
  });
}

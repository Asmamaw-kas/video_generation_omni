import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
import { db } from "@/db";
import { generations, users, videos, type VideoRow } from "@/db/schema";
import { getAuthUser } from "@/lib/auth";
import { DEFAULT_PROMPT, TRIAL_DURATION } from "@/lib/config";

export async function POST(req: Request) {
  const auth = await getAuthUser(req);
  if (!auth) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const { user } = auth;

  let body: { prompt?: string; duration?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "BAD_REQUEST" }, { status: 400 });
  }

  const prompt = (body.prompt ?? "").trim();
  const duration = Number(body.duration) || TRIAL_DURATION;

  if (!prompt || prompt.length > 800) {
    return NextResponse.json({ error: "INVALID_PROMPT" }, { status: 400 });
  }

  // --- Access rules ---
  if (!user.isPremium && user.trialUsed) {
    return NextResponse.json({ error: "TRIAL_EXHAUSTED" }, { status: 402 });
  }
  if (!user.isPremium && prompt !== DEFAULT_PROMPT) {
    return NextResponse.json({ error: "PROMPT_LOCKED" }, { status: 403 });
  }
  if (!user.isPremium && duration > TRIAL_DURATION) {
    return NextResponse.json({ error: "DURATION_LOCKED" }, { status: 403 });
  }

  const kind = user.isPremium ? "premium" : "trial";

  // --- Pick a video from the database (trial renders come from the pre-seeded library) ---
  let pool: VideoRow[];
  if (kind === "trial") {
    pool = await db.select().from(videos).where(eq(videos.tier, "trial")).orderBy(videos.id);
  } else if (duration >= 60) {
    pool = await db.select().from(videos).where(eq(videos.tier, "premium")).orderBy(desc(videos.id));
  } else {
    pool = await db.select().from(videos).orderBy(desc(videos.id));
  }
  if (pool.length === 0) {
    pool = await db.select().from(videos).orderBy(videos.id);
  }
  if (pool.length === 0) {
    return NextResponse.json({ error: "NO_VIDEOS" }, { status: 503 });
  }
  const pick = kind === "trial" ? pool[0] : pool[Math.floor(Math.random() * pool.length)];

  const [generation] = await db
    .insert(generations)
    .values({
      userId: user.id,
      videoId: pick.id,
      prompt,
      durationSeconds: duration,
      kind,
    })
    .returning();

  if (kind === "trial") {
    await db.update(users).set({ trialUsed: true }).where(eq(users.id, user.id));
  }

  return NextResponse.json({
    generation: {
      id: generation.id,
      prompt: generation.prompt,
      durationSeconds: generation.durationSeconds,
      kind: generation.kind,
      createdAt: generation.createdAt,
      videoUrl: pick.url,
      poster: pick.poster,
      title: pick.title,
    },
  });
}

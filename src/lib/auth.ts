import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, type UserRow } from "@/db/schema";
import { validateInitData, type TgUser } from "./telegram";

const DEMO_USER: TgUser = {
  id: 700000001,
  first_name: "Demo",
  username: "demo_creator",
};

/**
 * Resolve (and upsert) the user for a request.
 * Reads Telegram initData from the `x-telegram-init-data` header.
 * When no initData is present (browser preview outside Telegram) a demo user is used.
 */
export async function getAuthUser(
  request: Request
): Promise<{ user: UserRow; demo: boolean } | null> {
  const initData = request.headers.get("x-telegram-init-data") ?? "";

  let tg: TgUser | undefined;
  let demo = false;

  if (initData) {
    const v = validateInitData(initData);
    if (!v.ok || !v.user) return null;
    tg = v.user;
  } else {
    tg = DEMO_USER;
    demo = true;
  }

  const existing = await db
    .select()
    .from(users)
    .where(eq(users.telegramId, tg.id))
    .limit(1);

  if (existing[0]) {
    const [u] = await db
      .update(users)
      .set({
        username: tg.username ?? null,
        firstName: tg.first_name ?? null,
        lastName: tg.last_name ?? null,
        photoUrl: tg.photo_url ?? null,
      })
      .where(eq(users.id, existing[0].id))
      .returning();
    return { user: u, demo };
  }

  const [u] = await db
    .insert(users)
    .values({
      telegramId: tg.id,
      username: tg.username ?? null,
      firstName: tg.first_name ?? null,
      lastName: tg.last_name ?? null,
      photoUrl: tg.photo_url ?? null,
    })
    .returning();

  return { user: u, demo };
}

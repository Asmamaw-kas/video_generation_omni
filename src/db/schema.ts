import {
  pgTable,
  serial,
  text,
  integer,
  bigint,
  boolean,
  timestamp,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  telegramId: bigint("telegram_id", { mode: "number" }).notNull().unique(),
  username: text("username"),
  firstName: text("first_name"),
  lastName: text("last_name"),
  photoUrl: text("photo_url"),
  trialUsed: boolean("trial_used").notNull().default(false),
  isPremium: boolean("is_premium").notNull().default(false),
  premiumSince: timestamp("premium_since", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const videos = pgTable("videos", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  url: text("url").notNull(),
  poster: text("poster"),
  tier: text("tier").notNull().default("trial"), // 'trial' | 'premium'
  durationSeconds: integer("duration_seconds").notNull().default(30),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const generations = pgTable("generations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  videoId: integer("video_id").references(() => videos.id, {
    onDelete: "set null",
  }),
  prompt: text("prompt").notNull(),
  durationSeconds: integer("duration_seconds").notNull().default(30),
  kind: text("kind").notNull().default("trial"), // 'trial' | 'premium'
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  method: text("method").notNull(), // 'telebirr' | 'cbe'
  amount: text("amount").notNull(),
  plan: text("plan").notNull().default("premium"),
  status: text("status").notNull().default("pending"), // 'pending' | 'approved' | 'rejected'
  screenshotData: text("screenshot_data"), // base64 data URL
  adminMessageId: bigint("admin_message_id", { mode: "number" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type UserRow = typeof users.$inferSelect;
export type VideoRow = typeof videos.$inferSelect;
export type GenerationRow = typeof generations.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;

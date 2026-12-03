# VideoAI Studio — Telegram Mini App

AI video generation Mini App with a free trial → manual payment (Telebirr / CBE) → Telegram-based admin review flow.

## How it works

1. **Trial** — every Telegram user gets **1 free generation** (30 seconds, locked to the default prompt). The rendered video is served from the pre-seeded `videos` table.
2. **Paywall** — after the trial is used, generating again shows the Premium paywall (Telebirr / CBE instructions).
3. **Payment proof** — the user transfers the amount, uploads the confirmation **screenshot in the Mini App**.
4. **Admin review on Telegram** — the screenshot is instantly forwarded by the bot to `ADMIN_TELEGRAM_CHAT_ID` with the user's details (name, @username, Telegram ID, method, amount) and **Approve / Reject** inline buttons.
5. **Unlock + notify** — approving sets `is_premium = true` and the bot messages the user in Telegram. The Mini App also polls and unlocks automatically.
6. **Premium** — custom prompts, the **1-minute** duration option and unlimited renders.

A fallback admin panel lives at `/admin` (protected by `ADMIN_SECRET`).

## Setup

1. Create a bot with **@BotFather** → get `TELEGRAM_BOT_TOKEN`.
2. Create a Mini App in BotFather (`/newapp`) pointing at your deployed URL, or just rely on the `/start` button the bot sends.
3. Get your admin chat id (message `@userinfobot`) → `ADMIN_TELEGRAM_CHAT_ID`.
4. Fill `.env` (see `.env.example`) and deploy with HTTPS.
5. Register the webhook once:

   ```
   curl "https://YOUR_DOMAIN/api/telegram/setup?secret=YOUR_TELEGRAM_WEBHOOK_SECRET"
   ```

6. Open the bot → `/start` → **Open VideoAI Studio**.

## Database

- `users` — Telegram profile + `trial_used` / `is_premium`
- `videos` — render library served as results (seeded, `trial` 30s / `premium` 60s tiers)
- `generations` — every render (prompt, duration, kind)
- `payments` — screenshot submissions (`pending` / `approved` / `rejected`, base64 screenshot, admin message id)

Apply schema changes with `npx drizzle-kit push`.

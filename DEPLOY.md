# VideoAI Studio — Deployment & Telegram Setup Guide

This guide takes you from zero to a live Telegram Mini App on Render, step by step.

---

## Prerequisites

- A [GitHub](https://github.com) account (free)
- A [Render](https://render.com) account (free tier works)
- A Telegram account to create the bot

---

## Step 1 — Create the Telegram Bot

1. Open Telegram and search for **@BotFather**.
2. Send `/newbot`, follow the prompts, and copy the **bot token** (looks like `123456789:AAFxxx...`).
3. Send `/mybots` → choose your bot → **Bot Settings → Menu Button → Configure Menu Button** and set the URL to your Render URL (you can update this after deploy).

> **Get your admin Telegram ID:** Message **@userinfobot** on Telegram. It replies with your numeric user ID. This goes in `ADMIN_TELEGRAM_CHAT_ID`.

---

## Step 2 — Push code to GitHub

```bash
# Inside the project folder
git init
git add .
git commit -m "initial commit"

# Create a new repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/videoai-studio.git
git branch -M main
git push -u origin main
```

---

## Step 3 — Create a PostgreSQL database on Render

1. Go to [render.com/dashboard](https://render.com/dashboard) and click **New → PostgreSQL**.
2. Give it a name (e.g. `videoai-db`), choose the **Free** plan, click **Create Database**.
3. Wait ~1 minute for it to provision, then copy the **Internal Database URL** — you'll need it next.

---

## Step 4 — Deploy the Next.js app on Render

1. Click **New → Web Service** in Render.
2. Connect your GitHub repo.
3. Configure the service:

| Setting | Value |
|---|---|
| **Name** | `videoai-studio` (or anything) |
| **Region** | Closest to your users |
| **Branch** | `main` |
| **Runtime** | `Node` |
| **Build Command** | `npm install && npm run build` |
| **Start Command** | `npm run start` |
| **Plan** | Free (or Starter for no spin-down) |

4. Scroll to **Environment Variables** and add every variable from `.env.example`:

| Key | Value |
|---|---|
| `DATABASE_URL` | Paste the **Internal Database URL** from Step 3 |
| `TELEGRAM_BOT_TOKEN` | Your bot token from BotFather |
| `ADMIN_TELEGRAM_CHAT_ID` | Your numeric Telegram user ID |
| `TELEGRAM_WEBHOOK_SECRET` | A random secret — run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste the output |
| `NEXT_PUBLIC_APP_URL` | Leave **blank for now** — fill in after deploy (see Step 5) |
| `ADMIN_SECRET` | A strong password for the `/admin` panel |
| `PREMIUM_PRICE_ETB` | `199` (or your price) |
| `TELEBIRR_NUMBER` | Your Telebirr number |
| `CBE_ACCOUNT` | Your CBE account number |
| `CBE_ACCOUNT_NAME` | Your CBE account name |

5. Click **Create Web Service**. Render will build and deploy — takes ~3–5 minutes.

---

## Step 5 — Set NEXT_PUBLIC_APP_URL and redeploy

Once deployed, Render gives you a URL like `https://videoai-studio.onrender.com`.

1. Go to your web service → **Environment** → edit `NEXT_PUBLIC_APP_URL` and set it to that URL (no trailing slash).
2. Render will automatically redeploy.

---

## Step 6 — Apply the database schema

Open the Render **Shell** tab for your web service (or run locally with the production `DATABASE_URL`):

```bash
npx drizzle-kit push
```

This creates all four tables (`users`, `videos`, `generations`, `payments`).

---

## Step 7 — Seed the videos table

The app serves pre-loaded videos as "AI-generated" results. Add your video files to the `videos` table:

```bash
npm run db:seed
```

> **Important:** The seed script uses sample Google video URLs as placeholders. Before going live, replace them in `scripts/seed.ts` with your own hosted `.mp4` files (upload to Cloudflare R2, AWS S3, or any CDN). Trial videos should be ~30s and premium videos ~60s.

---

## Step 8 — Register the Telegram webhook

After deploy, hit this URL once in your browser (or curl):

```
https://YOUR_APP_URL/api/telegram/setup?secret=YOUR_TELEGRAM_WEBHOOK_SECRET
```

You should get back:
```json
{ "webhookUrl": "https://...", "telegram": { "ok": true, "result": true } }
```

Telegram will now forward all bot messages and callback button presses to your app.

---

## Step 9 — Set up the Mini App in BotFather

1. Message **@BotFather** → `/newapp` (or `/myapps` if you already have one).
2. Choose your bot, then set:
   - **Title:** VideoAI Studio
   - **Description:** Turn a sentence into a cinematic video
   - **URL:** `https://YOUR_APP_URL` (the Render URL)
3. BotFather gives you a `t.me/YourBot/appname` link. That's your Mini App link.

Alternatively, the bot's `/start` command already sends an **"Open VideoAI Studio"** button automatically — no extra BotFather setup needed.

---

## Step 10 — Test end-to-end

1. Open Telegram → search your bot → send `/start`.
2. Tap **Open VideoAI Studio**.
3. The app loads, auto-creates your user, and shows the generator.
4. Tap **Generate free video** — you should see the generating animation and then a result.
5. Try the paywall: tap "Unlock Premium", submit a screenshot. You (as admin) will receive it in Telegram with **Approve / Reject** buttons.
6. Tap **Approve** — the user gets a Telegram notification and Premium unlocks in the app.

---

## Running locally (development)

```bash
# 1. Copy and fill in environment variables
cp .env.example .env
# Edit .env with your values

# 2. Start a local PostgreSQL (e.g. via Docker)
docker run -d --name videoai-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=app_db -p 5432:5432 postgres:16

# 3. Push schema
npm run db:push

# 4. Seed videos
npm run db:seed

# 5. Start dev server
npm run dev
# → http://localhost:3000
```

The app works in a normal browser for development — it creates a "demo" user automatically when no Telegram `initData` is present.

---

## Admin panel

Visit `https://YOUR_APP_URL/admin` and enter your `ADMIN_SECRET` to review payment screenshots manually — this is a fallback; the primary flow is Telegram inline buttons.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| Bot doesn't respond to `/start` | Check the webhook: visit `/api/telegram/setup?secret=...` again |
| `DATABASE_URL` error on Render | Make sure you used the **Internal** URL (only works within Render's network) |
| Videos not showing | Run `npm run db:seed` and confirm `select count(*) from videos` returns rows |
| Webhook returns 401 | `TELEGRAM_WEBHOOK_SECRET` in env must match the one you passed to `/api/telegram/setup` |
| App loads but shows "Could not connect" | `NEXT_PUBLIC_APP_URL` is wrong, or the service is spinning up (free tier sleeps after 15 min) |
| Free tier cold starts | Upgrade to Render **Starter** ($7/mo) or use an uptime monitor to ping `/api/health` every 10 min |

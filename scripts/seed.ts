import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { videos } from "../src/db/schema";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL!,
  ssl: { rejectUnauthorized: false },
});
const db = drizzle(pool);

const SEED_VIDEOS = [
  // ── Trial videos ─────────────────────────────────────────────────────
  {
    title: "The Apple Audition",
    url: "https://www.image2url.com/r2/default/videos/1796334219105-29f2ca3a-4b6a-464d-ad40-ee7919032f49.mp4",
    poster: null,
    tier: "trial",
    durationSeconds: 30,
  },
  {
    title: "Golden Mountain Peaks",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    poster: null,
    tier: "trial",
    durationSeconds: 30,
  },
  {
    title: "Ocean Sunset Timelapse",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    poster: null,
    tier: "trial",
    durationSeconds: 30,
  },

  // ── Premium videos ───────────────────────────────────────────────────
  {
    title: "The Apple Audition — Premium",
    url: "https://www.image2url.com/r2/default/videos/1796334219105-29f2ca3a-4b6a-464d-ad40-ee7919032f49.mp4",
    poster: null,
    tier: "premium",
    durationSeconds: 60,
  },
  {
    title: "Cinematic City Flyover",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    poster: null,
    tier: "premium",
    durationSeconds: 60,
  },
  {
    title: "Neon Rain Street Scene",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
    poster: null,
    tier: "premium",
    durationSeconds: 60,
  },
  {
    title: "Abstract Particle Storm",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4",
    poster: null,
    tier: "premium",
    durationSeconds: 60,
  },
];

async function main() {
  console.log("🌱  Seeding videos table...");
  for (const v of SEED_VIDEOS) {
    await db.insert(videos).values(v).onConflictDoNothing();
    console.log(`  ✓ ${v.tier.padEnd(8)} ${v.title}`);
  }
  console.log("✅  Done.");
  await pool.end();
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

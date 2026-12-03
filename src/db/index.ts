import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __pgPool?: Pool;
  __drizzleDb?: NodePgDatabase;
};

function getDb(): NodePgDatabase {
  if (globalForDb.__drizzleDb) return globalForDb.__drizzleDb;

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is required");
  }

  const pool = new Pool({
    connectionString: databaseUrl,
    // Works for both Render internal and external connections.
    // rejectUnauthorized:false accepts self-signed certs used on Render's
    // internal network without breaking external SSL connections.
    ssl: { rejectUnauthorized: false },
  });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__pgPool = pool;
    globalForDb.__drizzleDb = drizzle(pool);
    return globalForDb.__drizzleDb;
  }

  return drizzle(pool);
}

export const db = new Proxy({} as NodePgDatabase, {
  get(_target, prop) {
    return (getDb() as unknown as Record<string | symbol, unknown>)[prop];
  },
});

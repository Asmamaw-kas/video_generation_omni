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

  const pool = new Pool({ connectionString: databaseUrl });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__pgPool = pool;
    globalForDb.__drizzleDb = drizzle(pool);
  }

  return drizzle(pool);
}

// Export a lazy proxy so the module can be imported at build time
// without DATABASE_URL — the error is only thrown on first query.
export const db = new Proxy({} as NodePgDatabase, {
  get(_target, prop) {
    return (getDb() as unknown as Record<string | symbol, unknown>)[prop];
  },
});

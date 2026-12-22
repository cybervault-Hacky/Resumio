import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/lib/env";
import * as schema from "./schema";

const globalForPool = globalThis as unknown as { resumioPool?: Pool };

function createPool(): Pool {
  const pool = new Pool({
    connectionString: env.databaseUrl,
    max: 10,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
  // Without a listener, a dropped idle connection would crash the process.
  pool.on("error", (error) => console.error("[db] idle connection failed:", error.message));
  return pool;
}

// Reused across hot reloads in development.
const pool = globalForPool.resumioPool ?? createPool();
if (!env.isProduction) globalForPool.resumioPool = pool;

export const db = drizzle(pool, { schema });
export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type Queryable = typeof db | Transaction;

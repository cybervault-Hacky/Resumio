import { readFileSync } from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { getTableName, is } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import { Client } from "pg";
import * as schema from "../src/db/schema";

loadEnvConfig(process.cwd(), true, { info: () => {}, error: console.error });

export const MIGRATIONS_FOLDER = path.resolve("drizzle");

export const APP_TABLES = Object.values(schema)
  .filter((value) => is(value, PgTable))
  .map((table) => getTableName(table as PgTable))
  .sort();

export function createClient(): Client {
  const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("Set DATABASE_URL (or DATABASE_URL_UNPOOLED) first. See .env.example.");
    process.exit(1);
  }
  return new Client({ connectionString });
}

export interface Inspection {
  database: string;
  host: string;
  serverVersion: string;
  tables: { schema: string; name: string; rows: number; size: string; isOurs: boolean }[];
  appliedMigrations: number;
  availableMigrations: number;
  /** Tables that share a name with ours but were not created by our migrations. */
  conflicts: string[];
}

/** Read-only: runs SELECT statements and changes nothing. */
export async function inspect(client: Client): Promise<Inspection> {
  const info = await client.query<{ database: string; version: string }>(
    "select current_database() as database, current_setting('server_version') as version",
  );
  const found = await client.query<{ schema: string; name: string; rows: string; size: string }>(`
    select n.nspname as schema, c.relname as name,
           greatest(c.reltuples, 0)::bigint as rows,
           pg_size_pretty(pg_total_relation_size(c.oid)) as size
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p')
      and n.nspname not in ('pg_catalog', 'information_schema')
      and n.nspname not like 'pg_toast%'
    order by 1, 2`);

  const hasJournal = found.rows.some(
    (t) => t.schema === "drizzle" && t.name === "__drizzle_migrations",
  );
  const applied = hasJournal
    ? Number(
        (await client.query("select count(*) as n from drizzle.__drizzle_migrations")).rows[0].n,
      )
    : 0;
  const journal = JSON.parse(
    readFileSync(path.join(MIGRATIONS_FOLDER, "meta/_journal.json"), "utf8"),
  ) as { entries: unknown[] };

  const tables = found.rows.map((t) => ({
    ...t,
    rows: Number(t.rows),
    isOurs: applied > 0 && t.schema === "public" && APP_TABLES.includes(t.name),
  }));

  return {
    database: info.rows[0]!.database,
    host: client.host,
    serverVersion: info.rows[0]!.version,
    tables,
    appliedMigrations: applied,
    availableMigrations: journal.entries.length,
    conflicts:
      applied > 0
        ? []
        : tables
            .filter((t) => t.schema === "public" && APP_TABLES.includes(t.name))
            .map((t) => t.name),
  };
}

export function printInspection(result: Inspection): void {
  console.log(`Database  ${result.database} on ${result.host}`);
  console.log(`Server    PostgreSQL ${result.serverVersion}`);
  console.log(`Migrations  ${result.appliedMigrations} of ${result.availableMigrations} applied`);
  if (result.tables.length === 0) {
    console.log("Tables    none, the database is empty");
    return;
  }
  console.log("Tables");
  for (const t of result.tables) {
    const owner = t.schema === "drizzle" ? "migrations" : t.isOurs ? "resumio" : "other";
    console.log(
      `  ${`${t.schema}.${t.name}`.padEnd(36)} ~${String(t.rows).padStart(6)} rows  ${t.size.padStart(8)}  ${owner}`,
    );
  }
}

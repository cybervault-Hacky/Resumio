/**
 * Starts a real PostgreSQL server for local development and tests.
 * Data is kept in .data/postgres. Stop it with Ctrl+C.
 *
 *   npm run db:local
 */
import { existsSync } from "node:fs";
import EmbeddedPostgres from "embedded-postgres";

const port = Number(process.env.LOCAL_DB_PORT ?? 5433);
const databaseDir = process.env.LOCAL_DB_DIR ?? "./.data/postgres";
const database = process.env.LOCAL_DB_NAME ?? "resumio";

const server = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
  onLog: () => {},
  onError: (error) => console.error(String(error)),
});

if (!existsSync(`${databaseDir}/PG_VERSION`)) await server.initialise();
await server.start();

const client = server.getPgClient();
await client.connect();
const { rowCount } = await client.query("select 1 from pg_database where datname = $1", [database]);
await client.end();
if (!rowCount) await server.createDatabase(database);

console.log(`PostgreSQL ready: postgresql://postgres:postgres@localhost:${port}/${database}`);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await server.stop();
    process.exit(0);
  });
}
setInterval(() => {}, 1 << 30);

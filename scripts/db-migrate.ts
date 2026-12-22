/**
 * Applies the SQL files in drizzle/ to the target database. Run: npm run db:migrate
 *
 * It inspects the database first and stops, without changing anything, when a table with
 * one of our names exists that our migrations did not create.
 */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { createClient, inspect, MIGRATIONS_FOLDER, printInspection } from "./db-shared";

async function main() {
  const client = createClient();
  await client.connect();
  try {
    const before = await inspect(client);
    printInspection(before);

    if (before.conflicts.length > 0) {
      console.error(
        `\nStopped, nothing was changed. These tables already exist and were not created by Resumio: ` +
          `${before.conflicts.join(", ")}.\nUse an empty Neon branch or database, or rename the existing tables.`,
      );
      process.exitCode = 1;
      return;
    }
    if (before.appliedMigrations === before.availableMigrations) {
      console.log("\nAlready up to date.");
      return;
    }

    await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER });
    const after = await inspect(client);
    console.log(
      `\nApplied ${after.appliedMigrations - before.appliedMigrations} migration(s). ` +
        `${after.tables.filter((t) => t.isOurs).length} Resumio tables are in place.`,
    );
  } finally {
    await client.end();
  }
}

main().catch((error: Error) => {
  console.error(`Migration failed: ${error.message}`);
  process.exit(1);
});

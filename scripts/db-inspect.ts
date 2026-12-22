/** Lists what is in the target database. Makes no changes. Run: npm run db:inspect */
import { createClient, inspect, printInspection } from "./db-shared";

async function main() {
  const client = createClient();
  await client.connect();
  try {
    const result = await inspect(client);
    printInspection(result);
    if (result.conflicts.length > 0) {
      console.log(
        `\nThese tables already exist and were not created by Resumio: ${result.conflicts.join(", ")}.` +
          "\n`npm run db:migrate` will refuse to run until that is resolved.",
      );
    }
  } finally {
    await client.end();
  }
}

main().catch((error: Error) => {
  console.error(`Inspection failed: ${error.message}`);
  process.exit(1);
});

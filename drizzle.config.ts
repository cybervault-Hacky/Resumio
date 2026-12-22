import { defineConfig } from "drizzle-kit";

// Used only to generate SQL from src/db/schema.ts. Migrations are applied with
// `npm run db:migrate`, which checks the target database before changing it.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
});

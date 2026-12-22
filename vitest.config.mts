import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@": path("./src"),
      // Next.js provides this module during a build. In tests it has nothing to guard.
      "server-only": path("./tests/support/empty.ts"),
    },
  },
  test: { include: ["tests/**/*.test.{ts,tsx}"] },
});

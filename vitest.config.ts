import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    environment: "node",
    // DB integrasi per worktree (tests/helpers/test-db.ts).
    globalSetup: ["tests/global-setup.ts"],
    // Di runtime Bun, `import { z } from "zod"` yang di-externalize terbaca
    // undefined; inline zod agar ditransform vite.
    server: { deps: { inline: ["zod"] } },
  },
});

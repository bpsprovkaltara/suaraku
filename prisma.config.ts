// Prisma config — see https://pris.ly/prisma-config
import { defineConfig } from "prisma/config";

// Load .env for local dev via Node's built-in loader (no `dotenv` dependency, so
// this also works in the slim production image where `dotenv` isn't hoisted and
// no .env file exists — env vars are injected by the runtime there).
try {
  process.loadEnvFile();
} catch {
  // No .env file (production / CI): DATABASE_URL comes from the environment.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: process.env["DATABASE_URL"],
    // Only used by `prisma migrate dev/diff` locally; unset (undefined) in prod.
    shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
  },
});

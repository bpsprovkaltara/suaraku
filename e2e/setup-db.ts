/**
 * Dijalankan webServer sebelum `next start`: buat ulang DB E2E dari templat
 * worktree lalu seed (data demo + akun uji). Nama DB harus sama dengan
 * `DATABASE_URL` yang disusun playwright.config.ts.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { prepareLocalTestDatabase } from "../tests/helpers/test-db";

const url = await prepareLocalTestDatabase("_e2e");
if (!url || url !== process.env.DATABASE_URL) {
  throw new Error(`DB E2E tidak cocok dengan DATABASE_URL server (${url ?? "TEST_DATABASE_URL kosong"})`);
}
const seed = spawnSync("bun", ["prisma/seed.ts"], {
  cwd: path.resolve(__dirname, ".."),
  env: { ...process.env, NODE_ENV: "test" },
  stdio: ["ignore", "ignore", "inherit"],
});
if (seed.status !== 0) throw new Error("seed DB E2E gagal");

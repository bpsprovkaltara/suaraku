/**
 * globalSetup Vitest (project `integration`): siapkan DB integrasi worktree
 * ini sekali per run. Tanpa `TEST_DATABASE_URL` (env atau `.env.test`), gagal.
 */
import type { TestProject } from "vitest/node";
import { prepareLocalTestDatabase } from "./helpers/test-db";

export default async function setup(project: TestProject): Promise<void> {
  const url = await prepareLocalTestDatabase();
  if (!url) {
    // Project integrasi tanpa DB adalah kegagalan, bukan skip hijau; `check` tetap bebas service.
    throw new Error("[suaraku-test-db] TEST_DATABASE_URL kosong: project integration butuh DB uji (lihat docs/testing.md).");
  }
  project.provide("suarakuTestDatabaseUrl", url);
}

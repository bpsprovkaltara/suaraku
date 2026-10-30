/**
 * globalSetup Vitest: siapkan DB integrasi worktree ini sekali per run.
 * Tanpa `TEST_DATABASE_URL` (env atau `.env.test`), suite integrasi skip.
 */
import type { TestProject } from "vitest/node";
import { prepareLocalTestDatabase } from "./helpers/test-db";

export default async function setup(project: TestProject): Promise<void> {
  const url = await prepareLocalTestDatabase();
  if (!url) {
    console.warn("[suaraku-test-db] TEST_DATABASE_URL kosong: suite integrasi di-skip (lihat docs/testing.md).");
  }
  project.provide("suarakuTestDatabaseUrl", url);
}

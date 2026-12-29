#!/usr/bin/env bun
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { Client } from "pg";
import { databaseUrl, loadEnvTest, testDatabaseNames, testServerUrl } from "../../../../tests/helpers/test-db";

loadEnvTest();
const server = testServerUrl();
if (!server) throw new Error("TEST_DATABASE_URL diperlukan; lihat docs/testing.md");
const adminUrl = new URL(server);
adminUrl.pathname = "/postgres";
const admin = new Client({ connectionString: adminUrl.toString() });
const slug = `verify_${randomBytes(8).toString("hex")}`;
const names = testDatabaseNames(slug, "_e2e");
await admin.connect();
let ownsNames = false;
try {
  const exists = await admin.query("SELECT datname FROM pg_database WHERE datname = ANY($1::text[])", [[names.template, names.run]]);
  if (exists.rowCount) throw new Error("Database uji sudah ada; tidak akan digunakan atau dihapus");
  ownsNames = true;
  const env = { ...process.env };
  delete env.E2E_PORT;
  delete env.AUTH_SECRET;
  delete env.APP_PUBLIC_URL;
  const result = spawnSync("bun", ["run", "test:e2e", "e2e/verify-suaraku.spec.ts", "--project=chromium", "--no-deps"], {
    stdio: "inherit",
    env: { ...env, CI: "", E2E_BASE_URL: "", E2E_SKIP_BUILD: "", TEST_DB_SLUG: slug,
      NEW_REMINDER_BASE_URL: "", NEW_REMINDER_API_KEY: "", REMINDER_API_URL: "", REMINDER_API_KEY: "", MENARA_BASE_URL: "", MENARA_API_KEY: "",
      VERIFY_DATABASE_URL: databaseUrl(server, names.run) },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
} finally {
  for (const name of ownsNames ? [names.run, names.template] : []) {
    if (!/^suaraku_verify_[0-9a-f]{16}_(?:e2e|tmpl)_test$/.test(name)) throw new Error("Nama cleanup ditolak");
    await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  }
  await admin.end();
}

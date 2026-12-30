/**
 * E2E Playwright: Chromium headless terhadap `next start` di port bebas
 * dengan DB uji `suaraku_<slug>_e2e_test` (lihat docs/testing.md).
 * `E2E_BASE_URL` menggantinya dengan server luar (mis. image produksi di CI):
 * tanpa webServer, tanpa DB lokal.
 */
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { defineConfig, devices, type PlaywrightTestConfig } from "@playwright/test";
import { databaseUrl, loadEnvTest, testDatabaseNames, testServerUrl, worktreeSlug } from "./tests/helpers/test-db";

function freePort(): string {
  const script =
    "const s=require('net').createServer().listen(0,'127.0.0.1',()=>{console.log(s.address().port);s.close()})";
  return execFileSync(process.execPath, ["-e", script]).toString().trim();
}

function localServer(): { baseURL: string; webServer: PlaywrightTestConfig["webServer"] } {
  loadEnvTest();
  const server = testServerUrl();
  if (!server) {
    throw new Error("E2E butuh TEST_DATABASE_URL (env atau .env.test); lihat docs/testing.md.");
  }
  const dbUrl = databaseUrl(server, testDatabaseNames(worktreeSlug(), "_e2e").run);

  // Port dipilih sekali di proses utama; worker mewarisi lewat env.
  process.env.E2E_PORT ??= freePort();
  process.env.E2E_SSO_PORT ??= freePort();
  const baseURL = `http://127.0.0.1:${process.env.E2E_PORT}`;
  const build = process.env.E2E_SKIP_BUILD === "1" ? "" : "bun run build && ";
  const env = {
    DATABASE_URL: dbUrl,
    NEXTAUTH_URL: baseURL,
    AUTH_SECRET: process.env.AUTH_SECRET ?? randomBytes(32).toString("base64"),
    AUTH_TRUST_HOST: "true",
    CRON_SECRET: "cron-e2e-test",
    MENARA_BASE_URL: "https://menara.example.test",
    MENARA_API_KEY: "menara-e2e-test",
  };
  const options = { reuseExistingServer: false, timeout: 600_000, stdout: "pipe" as const };
  return {
    baseURL,
    // Dijalankan berurutan: server SSO memakai build dan DB yang disiapkan server pertama.
    webServer: [
      {
        ...options,
        command: `bun e2e/setup-db.ts && ${build}bun --bun next start -H 127.0.0.1 -p ${process.env.E2E_PORT}`,
        url: `${baseURL}/login`,
        env,
      },
      {
        ...options,
        command: "bun e2e/sso-server.ts",
        url: `http://127.0.0.1:${process.env.E2E_SSO_PORT}/login?local=1`,
        // Bukan 127.0.0.1: Next.js mengubahnya menjadi localhost, sehingga alamat balik OIDC tidak cocok.
        env: { ...env, NEXTAUTH_URL: `http://localhost:${process.env.E2E_SSO_PORT}` },
      },
    ],
  };
}

function parsePositiveWorkers(raw: string | undefined, fallback: number): number {
  if (raw === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(raw)) {
    throw new Error(`Invalid PW_WORKERS=${JSON.stringify(raw)}: expected a positive integer.`);
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`Invalid PW_WORKERS=${JSON.stringify(raw)}: expected a positive integer.`);
  }
  return value;
}

const external = process.env.E2E_BASE_URL;
const { baseURL, webServer } = external ? { baseURL: external, webServer: undefined } : localServer();
const testIgnore = [];
if (!process.env.VERIFY_DATABASE_URL) testIgnore.push(/verify-suaraku\.spec\.ts/);
if (process.env.E2E_SCREENSHOTS !== "1") testIgnore.push(/sla-screenshot\.spec\.ts/);
if (external) testIgnore.push(/menara-cron\.spec\.ts/, /accounts-sso\.spec\.ts/);

export default defineConfig({
  testDir: "e2e",
  testIgnore,
  forbidOnly: !!process.env.CI,
  // Lulus setelah retry tetap gagal di CI; retry 1 hanya untuk merekam trace (TESTING.md §5).
  failOnFlakyTests: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : parsePositiveWorkers(process.env.PW_WORKERS, 2),
  globalTimeout: 45 * 60_000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /\.setup\.ts$/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, dependencies: ["setup"] },
  ],
  webServer,
});

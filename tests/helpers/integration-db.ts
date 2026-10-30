/**
 * Sisi Vitest helper DB uji: lihat `test-db.ts` untuk aturan nama dan
 * pembuatan DB. URL DB run dioper globalSetup lewat `provide`/`inject`.
 */
import { inject } from "vitest";
import { LOCAL_HOSTS, TEST_DB_NAME_PATTERN } from "./test-db";

declare module "vitest" {
  export interface ProvidedContext {
    suarakuTestDatabaseUrl: string | null;
  }
}

/** URL DB run dari globalSetup, atau `null` (suite integrasi skip) tanpa `TEST_DATABASE_URL`. */
export function testDatabaseUrl(): string | null {
  const value = inject("suarakuTestDatabaseUrl");
  if (!value) return null;
  const url = new URL(value);
  const name = decodeURIComponent(url.pathname.replace(/^\//, ""));
  return LOCAL_HOSTS.has(url.hostname) && TEST_DB_NAME_PATTERN.test(name) ? value : null;
}

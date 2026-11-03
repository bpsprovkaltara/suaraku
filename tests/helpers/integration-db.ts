/**
 * Sisi Vitest helper DB uji: lihat `test-db.ts` untuk aturan nama dan
 * pembuatan DB. URL DB run dioper globalSetup lewat `provide`/`inject`.
 */
import { inject } from "vitest";
import { LOCAL_HOSTS, TEST_DB_NAME_PATTERN } from "./test-db";

declare module "vitest" {
  export interface ProvidedContext {
    suarakuTestDatabaseUrl: string;
    /** Project Vitest yang menjalankan berkas ini (`vitest.config.ts`). */
    suarakuTestProject: "unit" | "integration";
  }
}

/** URL DB run dari globalSetup. Hanya untuk project `integration`; globalSetup-nya gagal tanpa `TEST_DATABASE_URL`. */
export function testDatabaseUrl(): string {
  // Project unit tidak punya globalSetup DB: test DB di sana akan skip diam-diam, jadi tolak.
  if (inject("suarakuTestProject") !== "integration") {
    throw new Error("Test ini memakai DB uji: ganti nama berkasnya menjadi *.integration.test.ts.");
  }
  const value = inject("suarakuTestDatabaseUrl");
  const url = new URL(value);
  const name = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!LOCAL_HOSTS.has(url.hostname) || !TEST_DB_NAME_PATTERN.test(name)) {
    throw new Error(`URL DB uji ditolak: host harus lokal dan nama cocok ${TEST_DB_NAME_PATTERN}.`);
  }
  return value;
}

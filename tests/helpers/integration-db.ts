/**
 * Sisi runner helper DB uji: lihat `test-db.ts` untuk aturan nama dan
 * pembuatan DB. `scripts/test.ts` menyiapkan DB run lalu mengoper URL-nya
 * lewat env (`SUARAKU_TEST_PROJECT`, `SUARAKU_TEST_DATABASE_URL`), karena
 * `bun test` tidak punya globalSetup maupun `provide`/`inject`.
 */
import { LOCAL_HOSTS, TEST_DB_NAME_PATTERN } from "./test-db";

/** URL DB run dari `scripts/test.ts integration`. Lane unit tidak mengisinya. */
export function testDatabaseUrl(): string {
  // Lane unit harus gagal saat berkas yang memerlukan DB salah ditempatkan.
  if (process.env.SUARAKU_TEST_PROJECT !== "integration") {
    throw new Error("Test ini memakai DB uji: gunakan akhiran .integration.test.ts atau .integration.test.tsx.");
  }
  const value = process.env.SUARAKU_TEST_DATABASE_URL ?? "";
  const url = new URL(value);
  const name = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!LOCAL_HOSTS.has(url.hostname) || !TEST_DB_NAME_PATTERN.test(name)) {
    throw new Error(`URL DB uji ditolak: host harus lokal dan nama cocok ${TEST_DB_NAME_PATTERN}.`);
  }
  return value;
}

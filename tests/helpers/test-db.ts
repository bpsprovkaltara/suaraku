/**
 * Database uji per worktree (TESTING.md workspace §2), tanpa ketergantungan
 * runner: dipakai lane integrasi `scripts/test.ts` dan, nanti, persiapan E2E.
 *
 * Nama diturunkan dari slug worktree: templat `suaraku_<slug>_tmpl_test`
 * dimigrasikan ulang hanya bila hash migrasi berubah, lalu DB run
 * `suaraku_<slug>_test` dibuat dari templat itu. Dua worktree memakai dua DB
 * sehingga suite integrasi bisa berjalan bersamaan.
 *
 * Koneksi server berasal dari `TEST_DATABASE_URL` (tanpa nama DB); URL
 * aplikasi `DATABASE_URL` tidak pernah dipakai sebagai fallback.
 */
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";

export const TEST_DB_NAME_PATTERN = /^[a-z0-9_]+_test$/;
export const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const HASH_PREFIX = "suaraku-schema:";
const ROOT = path.resolve(__dirname, "../..");

/** Sama dengan `snake()` di scripts/gc-test-dbs.py workspace. */
export function snake(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/** `main` untuk checkout utama, nama folder worktree untuk worktree lain. */
export function worktreeSlug(cwd = process.cwd(), env: Record<string, string | undefined> = process.env): string {
  const override = env.TEST_DB_SLUG?.trim();
  if (override) return snake(override) || "main";
  try {
    const git = (args: string[]) =>
      execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    const toplevel = git(["rev-parse", "--show-toplevel"]);
    const common = path.resolve(cwd, git(["rev-parse", "--git-common-dir"]));
    return path.dirname(common) === toplevel ? "main" : snake(path.basename(toplevel)) || "main";
  } catch {
    return "main";
  }
}

/** `suffix` memisahkan DB run lain (mis. `_e2e`) yang berbagi templat. */
export function testDatabaseNames(slug: string, suffix = ""): { template: string; run: string } {
  return { template: `suaraku_${slug}_tmpl_test`, run: `suaraku_${slug}${suffix}_test` };
}

/** Tolak nama di luar `^[a-z0-9_]+_test$` sebelum ada satu pun penulisan. */
export function assertTestDatabaseName(name: string): string {
  if (!TEST_DB_NAME_PATTERN.test(name)) {
    throw new Error(`Nama database uji "${name}" ditolak: wajib cocok ${TEST_DB_NAME_PATTERN}`);
  }
  return name;
}

/** URL server uji yang hanya boleh menunjuk host lokal; `null` bila tidak diisi. */
export function testServerUrl(env: Record<string, string | undefined> = process.env): URL | null {
  const value = env.TEST_DATABASE_URL?.trim();
  if (!value) return null;
  const url = new URL(value);
  if (!/^postgres(ql)?:$/.test(url.protocol)) {
    throw new Error("TEST_DATABASE_URL wajib berskema postgresql://");
  }
  // Prisma/pg menerima override host lewat query; tolak supaya target selalu lokal.
  if (!LOCAL_HOSTS.has(url.hostname) || url.searchParams.has("host")) {
    throw new Error("TEST_DATABASE_URL wajib menunjuk localhost/127.0.0.1");
  }
  return url;
}

export function databaseUrl(server: URL, name: string): string {
  const url = new URL(server);
  url.pathname = `/${assertTestDatabaseName(name)}`;
  return url.toString();
}

/** Hash isi `prisma/migrations`: templat dibangun ulang bila berubah. */
export function migrationsHash(folder = path.join(ROOT, "prisma/migrations")): string {
  const hash = createHash("sha256");
  const walk = (dir: string) => {
    for (const name of readdirSync(dir).sort()) {
      const file = path.join(dir, name);
      if (statSync(file).isDirectory()) walk(file);
      else hash.update(path.relative(folder, file)).update("\0").update(readFileSync(file)).update("\0");
    }
  };
  walk(folder);
  return hash.digest("hex");
}

/** Klien SQL minimal; dipisah agar guard bisa diuji tanpa server. */
export interface AdminClient {
  query(sql: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}

export interface PrepareOptions {
  server: URL;
  slug: string;
  suffix?: string;
  admin: AdminClient;
  hash: string;
  migrate: (templateUrl: string) => void;
}

/**
 * Pastikan templat mutakhir lalu buat ulang DB run dari templat. Nama
 * diperiksa sebelum query pertama dikirim.
 */
export async function prepareTestDatabase({ server, slug, suffix, admin, hash, migrate }: PrepareOptions): Promise<string> {
  const { template, run } = testDatabaseNames(slug, suffix);
  assertTestDatabaseName(template);
  assertTestDatabaseName(run);

  const existing = await admin.query(
    "SELECT shobj_description(oid, 'pg_database') AS comment FROM pg_database WHERE datname = $1",
    [template],
  );
  if (existing.rows[0]?.comment !== `${HASH_PREFIX}${hash}`) {
    await admin.query(`DROP DATABASE IF EXISTS "${template}" WITH (FORCE)`);
    await admin.query(`CREATE DATABASE "${template}"`);
    migrate(databaseUrl(server, template));
    await admin.query(`COMMENT ON DATABASE "${template}" IS '${HASH_PREFIX}${hash}'`);
  }
  await admin.query(`DROP DATABASE IF EXISTS "${run}" WITH (FORCE)`);
  await admin.query(`CREATE DATABASE "${run}" TEMPLATE "${template}"`);
  return databaseUrl(server, run);
}

/** `prisma migrate deploy` ke URL yang sudah lolos guard. */
export function prismaMigrate(templateUrl: string): void {
  const result = spawnSync("bunx", ["prisma", "migrate", "deploy"], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: templateUrl },
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`prisma migrate deploy gagal untuk templat uji:\n${result.stderr || result.stdout}`);
  }
}

/** `.env.test` worktree ini, atau milik checkout utama (berkas di-gitignore,
 * jadi worktree baru tidak membawanya). */
export function findEnvTest(): string | null {
  const local = path.join(ROOT, ".env.test");
  if (existsSync(local)) return local;
  try {
    const common = execFileSync("git", ["rev-parse", "--git-common-dir"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    const main = path.join(path.dirname(path.resolve(ROOT, common)), ".env.test");
    return existsSync(main) ? main : null;
  } catch {
    return null;
  }
}

/** Baca variabel `TEST_*` dari `.env.test` tanpa menimpa env yang sudah ada
 * (CI mengisi env langsung). Variabel lain di berkas sengaja diabaikan. */
export function loadEnvTest(): void {
  const file = findEnvTest();
  if (!file) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(TEST_[A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

/** Koneksi admin ke server uji lalu `prepareTestDatabase`; `null` tanpa `TEST_DATABASE_URL`. */
export async function prepareLocalTestDatabase(suffix = ""): Promise<string | null> {
  loadEnvTest();
  const server = testServerUrl();
  if (!server) return null;
  // URL server tanpa nama DB: koneksi admin memakai DB pemeliharaan `postgres`.
  const adminUrl = new URL(server);
  if (adminUrl.pathname === "" || adminUrl.pathname === "/") adminUrl.pathname = "/postgres";
  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  try {
    return await prepareTestDatabase({
      server,
      slug: worktreeSlug(),
      suffix,
      admin,
      hash: migrationsHash(),
      migrate: prismaMigrate,
    });
  } finally {
    await admin.end();
  }
}

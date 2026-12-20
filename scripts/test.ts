import { Glob } from "bun";
import { isAbsolute, relative } from "node:path";
import { prepareLocalTestDatabase } from "../tests/helpers/test-db";

const BATAS_MS = Number(process.env.SUARAKU_TEST_TIMEOUT_MS ?? 10 * 60 * 1000);
const DB_KOSONG = {
  SUARAKU_TEST_PROJECT: undefined,
  SUARAKU_TEST_DATABASE_URL: undefined,
};

async function jalankan(files: string[], options: string[], env: Record<string, string | undefined>): Promise<number> {
  const watch = options.includes("--watch");
  const proc = Bun.spawn([process.execPath, "test", "--isolate", "--no-orphans", ...options, ...files], {
    env: { ...process.env, ...env },
    stdio: ["inherit", "inherit", "inherit"],
    ...(watch ? {} : { timeout: BATAS_MS, killSignal: "SIGKILL" }),
  });
  const kode = await proc.exited;
  if (!watch && proc.signalCode === "SIGKILL") {
    console.error(`[test] proses dihentikan setelah batas ${BATAS_MS} ms.`);
    return 124;
  }
  return kode;
}

async function main(): Promise<number> {
  const [lane, ...args] = process.argv.slice(2);
  if (lane !== "unit" && lane !== "integration" && lane !== "all") {
    console.error("Pemakaian: bun scripts/test.ts <unit|integration|all> [-- <filter> --opsi=nilai]");
    return 2;
  }

  const filters: string[] = [];
  const options: string[] = [];
  for (const arg of args[0] === "--" ? args.slice(1) : args) {
    if (arg.startsWith("-")) options.push(arg);
    else filters.push(isAbsolute(arg) ? relative(process.cwd(), arg) : arg.replace(/^\.\//, ""));
  }

  if (lane === "all" && options.includes("--watch")) {
    console.error("[test] Pilih unit atau integration untuk --watch.");
    return 2;
  }
  if (process.env.CI && options.includes("--only")) {
    console.error("[test] --only dilarang di CI.");
    return 2;
  }

  const files = [...new Glob("**/*.test.{ts,tsx}").scanSync("tests")]
    .sort()
    .map((file) => `./tests/${file}`);
  const isIntegration = (file: string) => /\.integration\.test\.tsx?$/.test(file);
  const matches = (file: string) => !filters.length || filters.some((filter) => file.includes(filter));
  const unit = lane === "integration" ? [] : files.filter((file) => !isIntegration(file) && matches(file));
  const integration = lane === "unit" ? [] : files.filter((file) => isIntegration(file) && matches(file));

  if ((!unit.length && !integration.length) || (!filters.length && lane === "all" && (!unit.length || !integration.length))) {
    console.error(`[test] Tidak ada berkas yang cocok untuk lane ${lane}.`);
    return 1;
  }

  if (unit.length) {
    const kode = await jalankan(unit, options, DB_KOSONG);
    if (kode !== 0) return kode;
  }
  if (!integration.length) return 0;

  const url = await prepareLocalTestDatabase();
  if (!url) {
    console.error("[suaraku-test-db] TEST_DATABASE_URL kosong: lane integration butuh DB uji (lihat docs/testing.md).");
    return 1;
  }
  return jalankan(integration, options, {
    SUARAKU_TEST_PROJECT: "integration",
    SUARAKU_TEST_DATABASE_URL: url,
  });
}

process.exitCode = await main();

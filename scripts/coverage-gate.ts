import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { Glob } from "bun";
import { createCoverageMap, type CoverageMapData } from "istanbul-lib-coverage";
import { createSourceMapStore } from "istanbul-lib-source-maps";
import { coverageSource, instrumentSource } from "./coverage-instrument";
import thresholds from "./coverage-thresholds.json";

async function main(): Promise<number> {
  const snapshots = mkdtempSync(join(tmpdir(), "suaraku-coverage-"));
  try {
    const proc = Bun.spawn([process.execPath, "scripts/test.ts", "all", "--preload=./scripts/coverage-preload.ts"], {
      env: { ...process.env, SUARAKU_COVERAGE_DIR: snapshots },
      stdio: ["inherit", "inherit", "inherit"],
    });
    const status = await proc.exited;
    if (status !== 0) return status;

    const reports = readdirSync(snapshots);
    if (!reports.length) throw new Error("Bun tidak menghasilkan data coverage.");

    const coverage = createCoverageMap({});
    for (const name of reports) {
      const report = JSON.parse(readFileSync(join(snapshots, name), "utf8")) as CoverageMapData;
      coverage.merge(report);
    }

    // Masukkan sumber yang belum diuji dengan penghitung nol, tanpa mengimpor modul.
    const covered = new Set(coverage.files());
    for (const file of new Glob("src/**/*.{ts,tsx}").scanSync({ absolute: true })) {
      if (coverageSource(file) && !covered.has(file)) {
        coverage.addFileCoverage(instrumentSource(file).coverage);
      }
    }

    const mapped = await createSourceMapStore().transformCoverage(coverage);
    const total = mapped.getCoverageSummary().toJSON();
    const files = Object.fromEntries(mapped.files().sort().map((file) => [
      relative(process.cwd(), file),
      mapped.fileCoverageFor(file).toSummary().toJSON(),
    ]));
    mkdirSync("coverage", { recursive: true });
    writeFileSync(resolve("coverage/coverage-summary.json"), JSON.stringify({ total, ...files }, null, 2));

    let failed = false;
    for (const [metric, minimum] of Object.entries(thresholds.global)) {
      const { pct, covered, total: count } = total[metric as keyof typeof thresholds.global];
      console.log(`[coverage] ${metric}: ${pct}% (${covered}/${count}), minimum ${minimum}%`);
      if (count === 0 || pct < minimum) failed = true;
    }
    return failed ? 1 : 0;
  } finally {
    rmSync(snapshots, { recursive: true, force: true });
  }
}

process.exitCode = await main();

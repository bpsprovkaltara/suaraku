import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { afterAll } from "bun:test";
import { coverageSource, instrumentSource } from "./coverage-instrument";

const directory = process.env.SUARAKU_COVERAGE_DIR;
if (!directory) throw new Error("SUARAKU_COVERAGE_DIR diperlukan untuk preload coverage.");

Bun.plugin({
  name: "suaraku-istanbul-coverage",
  setup(build) {
    const src = resolve("src").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    build.onLoad({ filter: new RegExp(`^${src}/.*\\.tsx?$`) }, ({ path }) => {
      if (!coverageSource(path)) {
        return { contents: readFileSync(path, "utf8"), loader: path.endsWith(".tsx") ? "tsx" : "ts" };
      }
      return { contents: instrumentSource(path).contents, loader: "js" };
    });
  },
});

afterAll(() => {
  const { __coverage__ } = globalThis as typeof globalThis & { __coverage__?: object };
  if (__coverage__) writeFileSync(join(directory, `${randomUUID()}.json`), JSON.stringify(__coverage__));
});

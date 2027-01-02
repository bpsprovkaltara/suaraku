import { afterEach, describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";

import { monthRange } from "@/core/services/tickets/analytics-math";

const baca = (berkas: string) => readFileSync(new URL(`../${berkas}`, import.meta.url), "utf8");
const tzAwal = process.env.TZ;

// Batas bulan laporan dan tahun pada kode tiket memakai waktu lokal server.
describe("zona waktu server", () => {
  afterEach(() => {
    if (tzAwal === undefined) delete process.env.TZ;
    else process.env.TZ = tzAwal;
  });

  it("setiap jalur deploy menetapkan WITA", () => {
    expect(baca("Dockerfile").split("AS runner")[1]).toMatch(/TZ=Asia\/Makassar/);
    expect(baca("docker-compose.yml").split(/^ {2}app:/m)[1]).toMatch(/TZ: Asia\/Makassar/);
    expect(baca("nixpacks.toml")).toMatch(/^TZ = "Asia\/Makassar"$/m);
  });

  it("bulan laporan dimulai tengah malam WITA", () => {
    process.env.TZ = "Asia/Makassar";
    const r = monthRange(0, 2027);
    expect(r.start.toISOString()).toBe("2026-12-31T16:00:00.000Z");
    expect(r.end.toISOString()).toBe("2027-01-31T16:00:00.000Z");
  });
});

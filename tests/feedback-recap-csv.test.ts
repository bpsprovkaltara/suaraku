import { describe, it, expect } from "bun:test";

import { buildFeedbackRecapCsv } from "@/interface-adapters/http/feedback-recap-csv";
import type { FeedbackReportView } from "@/core/use-cases/anon-feedback/GetFeedbackReport";

function makeView(
  overrides: Partial<FeedbackReportView["current"]> & {
    label?: string;
    entriCreatedAt?: string;
  } = {},
): FeedbackReportView {
  const {
    masuk = 3,
    perKategori = [{ kategori: "Saran", n: 2 }, { kategori: null, n: 1 }],
    entri = [
      { isi: "Layanan bagus", kategoriBebas: "Saran", createdAt: new Date("2026-09-12") },
      { isi: "Proses lambat", kategoriBebas: "Saran", createdAt: new Date("2026-09-10") },
      { isi: "Tanpa topik", kategoriBebas: null, createdAt: new Date("2026-09-05") },
    ],
    label = "September 2026",
  } = overrides;
  return {
    periode: { label, bulan: 8, tahun: 2026 },
    current: { masuk, perKategori, entri },
    delta: { masuk: 1 },
  };
}

describe("buildFeedbackRecapCsv", () => {
  it("menghasilkan header meta + tiga section", () => {
    const { csv } = buildFeedbackRecapCsv(makeView(), () => new Date("2026-10-01T00:00:00Z"));
    const lines = csv.split("\n");

    expect(lines[0]).toBe('"Rekap Ide dan Masukan (Kanal Anonim)"');
    expect(lines[1]).toBe('"Periode","September 2026"');
    expect(lines[2]).toBe('"Diunduh","2026-10-01T00:00:00.000Z"');
    expect(lines[3]).toBe("");

    expect(lines).toContain('"Metrik","Nilai"');
    expect(lines).toContain('"Total Masukan","3"');
    expect(lines).toContain('"Kategori","Jumlah"');
    expect(lines).toContain('"Saran","2"');
    expect(lines).toContain('"Tanpa kategori","1"');
    expect(lines).toContain('"No","Tanggal","Kategori","Isi"');
  });

  it("filename di-slug dari periode.label", () => {
    const { filename } = buildFeedbackRecapCsv(makeView({ label: "Januari 2025" }));
    expect(filename).toBe("rekap-ide-masukan-januari-2025.csv");
  });

  it("escape karakter khusus dalam isi (koma, kutip, newline)", () => {
    const view = makeView({
      masuk: 1,
      perKategori: [],
      entri: [
        {
          isi: 'Pakde bilang, "bagus", tapi\ndi sini\nmacet',
          kategoriBebas: "Saran",
          createdAt: new Date("2026-09-01"),
        },
      ],
    });
    const { csv } = buildFeedbackRecapCsv(view);
    // Cell harus ter-wrap kutip ganda dengan inner quote di-escape jadi "" dan
    // newline tetap berada di dalam cell (tetap satu baris CSV logikal).
    const entriLine = csv.split("\n").find((l) => l.startsWith('"1",'));
    expect(entriLine).toBeDefined();
    expect(entriLine!).toContain('""bagus""'); // kutip dalam di-escape
    expect(entriLine!.startsWith('"1","')).toBe(true); // cell ter-wrap
  });

  it("tanggal terformat id-ID UTC (data day-rounded)", () => {
    const { csv } = buildFeedbackRecapCsv(
      makeView({
        masuk: 1,
        perKategori: [],
        entri: [
          { isi: "x", kategoriBebas: null, createdAt: new Date("2026-09-07") },
        ],
      }),
    );
    expect(csv).toContain('"07 Sep 2026"');
  });

  it("empty recap tetap well-formed (masuk=0, section kosong)", () => {
    const view = makeView({
      masuk: 0,
      perKategori: [],
      entri: [],
    });
    const { csv } = buildFeedbackRecapCsv(view);
    expect(csv).toContain('"Total Masukan","0"');
    expect(csv).toContain('"Kategori","Jumlah"');
    expect(csv).toContain('"Tanpa kategori","0"'); // guard row
    expect(csv).toContain('"No","Tanggal","Kategori","Isi"');
    // Tidak ada baris entri (hanya header section)
    expect(csv.split("\n").find((l) => /^"1",/.test(l))).toBeUndefined();
  });
});

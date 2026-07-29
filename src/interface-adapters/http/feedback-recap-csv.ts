import type { FeedbackReportView } from "@/core/use-cases/anon-feedback/GetFeedbackReport";

// CSV serialiser for the anonymous feedback monthly recap. Pure: takes the
// already-assembled view and returns a UTF-8 CSV body + download filename.
// Mirrors the multi-section layout of the on-screen recap and the ticket
// report's CSV export. Zero-knowledge invariant is preserved by construction —
// the view it consumes already omits id/identity (see AnonFeedback.toPublicView).

export type FeedbackRecapCsv = { csv: string; filename: string };

// RFC 4180 escaping: wrap every cell in double quotes and double any embedded quote.
function csvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

function fmtTanggal(iso: string | Date): string {
  // createdAt is day-rounded to UTC start-of-day at the repo layer, so format in UTC.
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function slugify(label: string): string {
  return label.toLowerCase().replace(/\s+/g, "-");
}

export function buildFeedbackRecapCsv(
  view: FeedbackReportView,
  now: () => Date = () => new Date(),
): FeedbackRecapCsv {
  const { periode, current } = view;
  const rows: (string | number | null | undefined)[][] = [];

  rows.push(["Rekap Ide dan Masukan (Kanal Anonim)"]);
  rows.push(["Periode", periode.label]);
  rows.push(["Diunduh", now().toISOString()]);
  rows.push([]);

  rows.push(["Metrik", "Nilai"]);
  rows.push(["Total Masukan", current.masuk]);
  rows.push([]);

  rows.push(["Kategori", "Jumlah"]);
  if (current.perKategori.length === 0) {
    rows.push(["Tanpa kategori", 0]);
  } else {
    for (const k of current.perKategori) {
      rows.push([k.kategori ?? "Tanpa kategori", k.n]);
    }
  }
  rows.push([]);

  rows.push(["No", "Tanggal", "Kategori", "Isi"]);
  current.entri.forEach((e, i) => {
    rows.push([i + 1, fmtTanggal(e.createdAt), e.kategoriBebas ?? "", e.isi]);
  });

  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");

  return { csv, filename: `rekap-ide-masukan-${slugify(periode.label)}.csv` };
}

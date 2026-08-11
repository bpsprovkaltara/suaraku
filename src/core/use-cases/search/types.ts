// Hasil agregat pencarian global topbar. Hanya berisi ringkasan navigasi
// (kode/judul/href) — tidak mengandung deskripsi panjang atau data internal
// agar tidak membocorkan row Prisma keluar layer infrastructure.
//
// INVARIANT: kanal anon-feedback (zero-knowledge) tidak pernah muncul di
// hasil agregat ini. SearchAggregator tidak memanggil repo anon-feedback.

export type SearchHitKind = "tiket" | "aspirasi" | "kb";

export type SearchHit = {
  kind: SearchHitKind;
  judul: string;
  /** Identifikasi terlihat user (mis. kode tiket/aspirasi atau slug). Boleh kosong untuk KB. */
  kode?: string;
  /** Baris sekunder (mis. kategori, tag, lokasi). */
  sub?: string;
  /** Path relatif untuk navigasi client-side. */
  href: string;
};

export type SearchResultsDTO = {
  tiket: SearchHit[];
  aspirasi: SearchHit[];
  kb: SearchHit[];
};

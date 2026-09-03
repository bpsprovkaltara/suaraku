/**
 * Daftar pengecualian sementara untuk pagar arsitektur.
 *
 * Setiap entri di sini adalah pelanggaran yang sudah ada sebelum pagar
 * dinyalakan. Daftar ini HANYA BOLEH MENYUSUT. Menambah file tanpa menaikkan
 * angka MAX-nya akan membuat CI merah — itu memang tujuannya.
 *
 * Setiap PR pembersihan wajib menurunkan MAX yang bersangkutan.
 * Lihat docs/refactor/ARCHITECTURE.md.
 */

/**
 * Path route App Router mengandung `(group)` dan `[param]`, yang bagi minimatch
 * adalah sintaks glob — tanpa di-escape, entri allowlist tak pernah cocok dan
 * pengecualiannya diam-diam tak berlaku.
 */
export function escapeGlob(path) {
  return path.replace(/[()[\]{}!*?+@]/g, "\\$&");
}

/** File yang melanggar arah dependensi antar lapisan. */
export const LAYER_ALLOWLIST = [];
export const LAYER_MAX = 0;

/** File yang melewati batas 600 baris. */
export const SIZE_ALLOWLIST = [
  "src/app/(app)/voting/[id]/voting-detail.tsx",
  "src/infrastructure/database/repositories/PrismaTicketRepository.ts",
  "src/app/(app)/tiket/[kode]/ticket-detail.tsx",
  "src/app/(app)/laporan/report-view.tsx",
  "src/app/(app)/kategori/kategori-management.tsx",
];
export const SIZE_MAX = 5;

/** File yang masih mengambil data awal halaman dari klien. */
export const CLIENT_FETCH_ALLOWLIST = [];
export const CLIENT_FETCH_MAX = 0;

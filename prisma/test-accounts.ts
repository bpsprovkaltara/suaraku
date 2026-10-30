import type { Role } from "../src/generated/prisma/client";

/**
 * Akun uji seragam (TESTING.md workspace §4): satu sumber untuk seed dev,
 * test, dan E2E. Login memakai username; sandi bukan rahasia. Seed menolak
 * menanamnya di produksi, di host non-lokal, atau di DB selain `suaraku`,
 * `*_dev`, `*_test`.
 */

export const TEST_PASSWORD = "Test1234!";

export interface TestAccount {
  username: string;
  nama: string;
  roles: Role[];
  nip: string;
  /** `null` = tanpa unit kerja. */
  unitKerja: string | null;
  /** Slug bidang seed untuk ADMIN (admin di-scope per bidang). */
  bidangSlug: string | null;
  aktif: boolean;
}

// NIP 18 digit dengan awalan 0000: jelas palsu, urut per peran.
export const TEST_ACCOUNTS: readonly TestAccount[] = [
  { username: "superadmin", nama: "Uji Superadmin", roles: ["SUPERADMIN"], nip: "000000000000001001", unitKerja: "Bagian Umum", bidangSlug: null, aktif: true },
  { username: "admin", nama: "Uji Admin", roles: ["ADMIN"], nip: "000000000000002001", unitKerja: null, bidangSlug: "ipds", aktif: true },
  { username: "pimpinan", nama: "Uji Pimpinan", roles: ["PIMPINAN"], nip: "000000000000003001", unitKerja: "Kepala BPS Provinsi", bidangSlug: null, aktif: true },
  { username: "pegawai", nama: "Uji Pegawai", roles: ["PEGAWAI"], nip: "000000000000004001", unitKerja: "Statistik Sosial", bidangSlug: null, aktif: true },
  // Peran sama dengan `pegawai`, unit lain: bahan uji isolasi data.
  { username: "pegawai2", nama: "Uji Pegawai 2", roles: ["PEGAWAI"], nip: "000000000000004002", unitKerja: "Neraca Wilayah", bidangSlug: null, aktif: true },
  { username: "nonaktif", nama: "Uji Nonaktif", roles: ["PEGAWAI"], nip: "000000000000004003", unitKerja: "Statistik Sosial", bidangSlug: null, aktif: false },
  { username: "tanpaunit", nama: "Uji Tanpa Unit", roles: ["PEGAWAI"], nip: "000000000000004004", unitKerja: null, bidangSlug: null, aktif: true },
];

/** Alasan seed ditolak, atau `null` bila boleh. */
export function seedRefusalReason(env: Record<string, string | undefined>): string | null {
  if (env.NODE_ENV === "production") return "NODE_ENV=production";
  const value = env.DATABASE_URL;
  if (!value) return "DATABASE_URL kosong";
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return "DATABASE_URL tidak valid";
  }
  // Prisma/pg menerima override host lewat query; host lokal yang membedakan dev.
  if (!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || url.searchParams.has("host")) {
    return `host database "${url.hostname}" bukan localhost`;
  }
  const name = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (name === "suaraku" || /^[a-z0-9_]+_(dev|test)$/.test(name)) return null;
  return `nama database "${name}" bukan suaraku, *_dev, atau *_test`;
}

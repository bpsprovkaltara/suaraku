/**
 * Logika murni aplikasi ponsel `/m`: path, tab aktif, tujuan notifikasi, dan
 * kesiapan form lapor. Tanpa akses `window` supaya bisa diuji di lane unit.
 */

/** Path dasar aplikasi ponsel. */
export const MOBILE_BASE_PATH = "/m";
export const MOBILE_LAPOR_PATH = `${MOBILE_BASE_PATH}/lapor`;
export const MOBILE_NOTIFIKASI_PATH = `${MOBILE_BASE_PATH}/notifikasi`;

/** Batas foto per laporan dari ponsel; batas lampiran per tiket tetap berlaku di server. */
export const MAX_FOTO_LAPORAN = 5;

/** Batas minimal sama dengan `createTicketSchema`, supaya tombol kirim tidak menipu. */
export const JUDUL_MIN = 5;
export const DESKRIPSI_MIN = 15;

/** Halaman detail tiket di aplikasi ponsel. */
export function mobileTicketHref(kode: string): string {
  return `${MOBILE_BASE_PATH}/tiket/${encodeURIComponent(kode)}`;
}

/** Tujuan setelah tiket dibuat; tanda unggah gagal ditampilkan di detail. */
export function tujuanSetelahKirim(kode: string, unggahGagal: boolean): string {
  return `${mobileTicketHref(kode)}?baru=1${unggahGagal ? "&unggahGagal=1" : ""}`;
}

/**
 * Tab aktif. Beranda juga aktif di detail tiket karena daftar laporan ada di sana;
 * tab lain cocok untuk path persis dan sub-path-nya.
 */
export function isMobileTabActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === MOBILE_BASE_PATH) {
    return pathname === MOBILE_BASE_PATH || pathname.startsWith(`${MOBILE_BASE_PATH}/tiket/`);
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Notifikasi yang terkait tiket dibuka di detail ponsel; selain itu tidak berpindah halaman. */
export function mobileNotificationHref(ticketKode: string | null): string | null {
  return ticketKode ? mobileTicketHref(ticketKode) : null;
}

export type LaporDraft = {
  kategoriSlug: string;
  judul: string;
  deskripsi: string;
};

/** Pesan pertama yang menghalangi pengiriman, atau `null` bila laporan siap dikirim. */
export function laporBelumLengkap(draft: LaporDraft): string | null {
  if (!draft.kategoriSlug) return "Pilih kategori kendala.";
  if (draft.judul.trim().length < JUDUL_MIN) return `Judul minimal ${JUDUL_MIN} karakter.`;
  if (draft.deskripsi.trim().length < DESKRIPSI_MIN) return `Deskripsi minimal ${DESKRIPSI_MIN} karakter.`;
  return null;
}

/** Lampiran gambar ditampilkan sebagai foto; sisanya sebagai tautan berkas. */
export function pisahkanLampiran<T extends { mime: string }>(attachments: T[]): { foto: T[]; berkas: T[] } {
  const isFoto = (a: T) => a.mime.startsWith("image/") && a.mime !== "image/svg+xml";
  return { foto: attachments.filter(isFoto), berkas: attachments.filter((a) => !isFoto(a)) };
}

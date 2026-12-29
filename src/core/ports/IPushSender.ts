// IPushSender — port keluar untuk push notification ke perangkat (Firebase
// Cloud Messaging). Implementasi konkret hidup di infrastructure.

export type KirimPushInput = {
  // Firebase Installation ID perangkat tujuan.
  fid: string;
  judul: string;
  teks: string;
  // Path relatif yang dibuka saat notifikasi diketuk, mis. /m/tiket/TKT-2026-0001.
  tautan: string;
  // Id notifikasi di aplikasi, agar ketukan menandainya sudah dibaca.
  notificationId: string | null;
};

export type HasilKirimPush =
  | { ok: true }
  // `tidakTerdaftar` = perangkat sudah tidak berlaku dan barisnya boleh dihapus.
  | { ok: false; tidakTerdaftar: boolean; kode: string };

export interface IPushSender {
  // false = kredensial Firebase belum diatur; kiriman push dilewati.
  aktif(): boolean;
  kirim(input: KirimPushInput): Promise<HasilKirimPush>;
}

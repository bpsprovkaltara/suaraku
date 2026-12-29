export type PlatformPerangkat = "WEB" | "ANDROID" | "IOS";

export type PerangkatPush = {
  fid: string;
  platform: PlatformPerangkat;
};

export interface IPerangkatPushRepository {
  // Upsert per fid: perangkat yang berganti akun pindah ke pemilik baru.
  simpan(data: { userId: string; fid: string; platform: PlatformPerangkat; userAgent: string | null }, now: Date): Promise<void>;
  // Hapus hanya bila perangkat milik `userId`; mengembalikan true bila terhapus.
  hapusMilik(userId: string, fid: string): Promise<boolean>;
  // Hapus tanpa cek pemilik (dipakai saat FCM menyatakan perangkat tidak terdaftar).
  hapus(fid: string): Promise<void>;
  listByUser(userId: string): Promise<PerangkatPush[]>;
}

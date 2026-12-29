// Outbox notifikasi: satu baris per penerima per kanal di luar aplikasi.

export type KanalNotifikasi = "PUSH" | "WA";
export type StatusKiriman = "MENUNGGU" | "MENGIRIM" | "TERKIRIM" | "GAGAL" | "DILEWATI";

export type BuatKirimanDTO = {
  kanal: KanalNotifikasi;
  kunci: string;
  judul: string;
  teks: string;
  tautan: string;
  topik?: string | null;
  mendesak?: boolean;
  wajib?: boolean;
  syaratBelumDibaca?: boolean;
  jadwalAt: Date;
  userId: string;
  notificationId?: string | null;
  ticketId?: string | null;
};

export type Kiriman = {
  id: string;
  kanal: KanalNotifikasi;
  kunci: string;
  judul: string;
  teks: string;
  tautan: string;
  topik: string | null;
  mendesak: boolean;
  wajib: boolean;
  syaratBelumDibaca: boolean;
  percobaan: number;
  userId: string;
  notificationId: string | null;
  ticketId: string | null;
};

export interface IKirimanNotifikasiRepository {
  // null bila `kunci` sudah ada (kejadian yang sama sudah diantrekan).
  buat(data: BuatKirimanDTO): Promise<{ id: string } | null>;
  // Klaim atomik baris yang jatuh tempo (dan klaim macet yang kedaluwarsa)
  // agar dua pengirim yang berjalan bersamaan tidak mengirim baris yang sama.
  klaimJatuhTempo(now: Date, limit: number): Promise<Kiriman[]>;
  selesai(id: string, status: "TERKIRIM" | "GAGAL" | "DILEWATI", alasan: string | null, now: Date): Promise<void>;
  jadwalUlang(id: string, jadwalAt: Date, alasan: string): Promise<void>;
}

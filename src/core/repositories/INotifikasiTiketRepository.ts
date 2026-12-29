import type { Priority, TicketStatus } from "@/core/entities/enums";

// Proyeksi baca untuk menyusun notifikasi tiket.
export type KonteksNotifTiket = {
  id: string;
  kode: string;
  judul: string;
  prioritas: Priority;
  status: TicketStatus;
  kategoriLabel: string;
  bidangId: string;
  pelaporId: string;
  assigneeId: string | null;
  assigneeNama: string | null;
};

// Pengguna aktif yang di-scope ke bidang tiket. `admin` = punya peran ADMIN.
export type PetugasBidang = { id: string; admin: boolean };

export type TiketMenungguKonfirmasi = {
  id: string;
  diselesaikanAt: Date;
  pengingatKonfirmasiAt: Date | null;
};

export interface INotifikasiTiketRepository {
  konteks(ticketId: string): Promise<KonteksNotifTiket | null>;
  petugasBidang(bidangId: string): Promise<PetugasBidang[]>;
  // Tiket SELESAI yang diselesaikan paling lambat `selesaiSebelum`.
  menungguKonfirmasi(selesaiSebelum: Date, limit: number): Promise<TiketMenungguKonfirmasi[]>;
  // Klaim atomik: true hanya untuk pemanggil pertama.
  klaimPengingatKonfirmasi(ticketId: string, now: Date): Promise<boolean>;
  // SELESAI → DITUTUP tanpa rating, dengan jejak TicketEvent. Atomik.
  tutupOtomatis(ticketId: string, teks: string, now: Date): Promise<boolean>;
}

// Outbound port ke direktori kepegawaian Menara. Core hanya mengenal bentuk
// datanya; HTTP, Zod, dan retry adalah urusan adapter di infrastructure.

export type MenaraStatus = "AKTIF" | "CUTI" | "PENSIUN" | "PINDAH" | "NON_AKTIF";

/**
 * Proyeksi pegawai Menara yang dipakai Suaraku. Menara memiliki seluruh field ini.
 * Field opsional yang absen berarti "pertahankan nilai lokal"; `null` berarti kosongkan.
 */
export type MenaraPegawaiRecord = {
  menaraPegawaiId: string;
  nip: string;
  nipBps?: string | null;
  nama: string;
  /** Sumber kebenaran username Suaraku; local-part dipakai sebagai username. */
  email: string;
  nomorWa?: string | null;
  /** URL HTTPS; Menara sudah memvalidasinya di hulu. */
  foto?: string | null;
  unitKerja?: string;
  status: MenaraStatus;
  /** ISO-8601 dari Menara; penanda kesegaran. */
  updatedAt: string;
  deleted: boolean;
};

export type MenaraChangePage = {
  records: MenaraPegawaiRecord[];
  nextCursor: string;
  hasMore: boolean;
};

export type MenaraSnapshotPage = {
  records: MenaraPegawaiRecord[];
  snapshotCursor: string;
  nextAfterId: string | null;
  hasMore: boolean;
};

export interface IMenaraDirectory {
  getChanges(since: string, limit?: number): Promise<MenaraChangePage>;
  getSnapshotPage(input: {
    afterId?: string;
    snapshotCursor?: string;
    limit?: number;
  }): Promise<MenaraSnapshotPage>;
}

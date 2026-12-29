import type { Priority, TicketStatus } from "@/core/entities/enums";
import type { SlaAksi } from "@/core/services/tickets/sla-policy";

// Tiket terbuka ber-SLA yang mungkin perlu peringatan atau pengingat.
export type SlaCandidate = {
  id: string;
  kode: string;
  judul: string;
  status: TicketStatus;
  prioritas: Priority;
  bidangId: string;
  assigneeId: string | null;
  mulaiAt: Date;
  tenggatAt: Date;
  slaMendekatiAt: Date | null;
  slaTerlampauiAt: Date | null;
  slaPengingatKe: number;
  slaPengingatAt: Date | null;
};

export interface ITicketSlaRepository {
  /** Tiket BARU/DIPROSES dengan tenggat yang belum menghabiskan jatah pengingat. */
  listCandidates(limit: number): Promise<SlaCandidate[]>;
  /**
   * Tandai aksi secara atomik dengan syarat kondisi saat dibaca masih sama.
   * false bila proses lain sudah mengklaimnya (cron tumpang tindih) — jangan kirim ulang.
   */
  claim(candidate: SlaCandidate, aksi: Exclude<SlaAksi, null>, now: Date): Promise<boolean>;
}

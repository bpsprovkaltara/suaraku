import type {
  Priority,
  Role,
  TicketEventType,
  TicketStatus,
} from "@/core/entities/enums";
import type { Ticket } from "@/core/entities/Ticket";
import type { SlaPatch } from "@/core/services/tickets/sla-policy";

// ── Read models (CQRS-lite) ──────────────────────────────────────────────────
// Rich, join-shaped projections for list/detail views. Kept separate from the
// Ticket write entity so display queries stay efficient and explicit.

export type TicketRowDTO = {
  id: string;
  kode: string;
  judul: string;
  status: TicketStatus;
  prioritas: Priority;
  updatedAt: string;
  rating: number | null;
  kategori: { slug: string; label: string; icon: string | null; bidangColor: string };
  assignee: { inisial: string | null; nama: string; bidangColor: string | null } | null;
  /** Snapshot SLA (ISO); null bila kategorinya tanpa SLA saat tiket dibuat. */
  sla: TicketSlaDTO | null;
};

export type TicketSlaDTO = {
  mulaiAt: string;
  tenggatAt: string;
  tertundaSejak: string | null;
  diselesaikanAt: string | null;
};

export type TicketDetailDTO = TicketRowDTO & {
  deskripsi: string;
  lokasi: string | null;
  ulasan: string | null;
  createdAt: string;
  bidangLabel: string;
  pelaporId: string;
  bidangId: string;
  pelapor: { nama: string; inisial: string | null };
  attachments: TicketAttachmentDTO[];
  events: {
    id: string;
    tipe: TicketEventType;
    teks: string;
    createdAt: string;
    user: {
      nama: string;
      inisial: string | null;
      role: Role;
      bidangColor: string | null;
    } | null;
    attachments: TicketAttachmentDTO[];
  }[];
};

export type TicketAttachmentDTO = {
  id: string;
  namaFile: string;
  mime: string;
  size: number;
  createdAt: string;
  uploadedBy: { nama: string; inisial: string | null } | null;
};

export type AttachmentRecord = TicketAttachmentDTO & {
  path: string;
  ticketId: string;
  pelaporId: string;
  bidangId: string;
  ticketKode: string;
};

// Lean context for mutation use cases — enough to authorise + run the machine.
export type TicketContext = {
  id: string;
  kode: string;
  status: TicketStatus;
  pelaporId: string;
  assigneeId: string | null;
  bidangId: string;
  createdAt: Date;
  tenggatAt: Date | null;
  tertundaSejak: Date | null;
  diselesaikanAt: Date | null;
};

export type InboxStats = {
  baru: number;
  diproses: number;
  tertunda: number;
  belumDitugaskan: number;
  selesai: number;
  ditutup: number;
};

export type PaginatedResult<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export type AnalyticsOverview = {
  ringkasan: {
    total: number;
    selesaiPct: number;
    avgHari: number;
    kepuasan: number;
    jumlahPenilaian: number;
  };
  bulanan: { bln: string; masuk: number; selesai: number }[];
  kategori: {
    slug: string;
    label: string;
    icon: string | null;
    bidangColor: string;
    count: number;
  }[];
  admin: {
    nama: string;
    inisial: string | null;
    bidangLabel: string;
    bidangColor: string;
    tiket: number;
    avgHari: number;
    rating: number;
  }[];
  status: { status: TicketStatus; n: number }[];
  kepuasan: { star: number; n: number }[];
};

/**
 * MonthlyReport — aggregate for a single calendar month [start, end) range.
 * Cohort semantics:
 *   ringkasan.masuk    = tickets CREATED in range.
 *   ringkasan.selesai  = TUTUP events IN range (closed-in-month throughput).
 *   status             = tickets CREATED in range by CURRENT status (not historical snapshot).
 *   kategori           = top categories among tickets created in range.
 *   admin              = per assignee derived from TUTUP events in range (ADMIN role only).
 *   kepuasan           = ratings of tickets whose TUTUP event falls in range.
 */
export type MonthlyReport = {
  ringkasan: {
    masuk: number;
    selesai: number;
    // Throughput ratio: selesai/masuk*100 — can exceed 100% in a catch-up month. 0 when masuk=0.
    selesaiPct: number;
    avgHari: number;
    kepuasan: number;
    jumlahPenilaian: number;
  };
  kategori: {
    slug: string;
    label: string;
    icon: string | null;
    bidangColor: string;
    count: number;
  }[];
  admin: {
    nama: string;
    inisial: string | null;
    bidangLabel: string;
    bidangColor: string;
    tiket: number;
    avgHari: number;
    rating: number;
  }[];
  status: { status: TicketStatus; n: number }[];
  kepuasan: { star: number; n: number }[];
};

export type TicketInboxFilter = {
  status?: TicketStatus;
  statusIn?: TicketStatus[];
  statusNot?: TicketStatus;
  assignee?: "none";
  kategoriSlug?: string;
  /** Case-insensitive match on judul or kode. */
  search?: string;
  page?: number;
  pageSize?: number;
};

export type TicketMineFilter = {
  search?: string;
};

// An audit-trail event appended atomically with a ticket mutation.
export type TicketEventInput = {
  tipe: TicketEventType;
  teks: string;
  userId: string | null;
};

export type CreateTicketDTO = {
  judul: string;
  deskripsi: string;
  prioritas: Priority;
  lokasi: string | null;
  kategoriId: string;
  pelaporId: string;
  tenggatAt: Date | null;
};

export type UpdateTicketDTO = {
  judul: string;
  deskripsi: string;
  prioritas: Priority;
  lokasi: string | null;
};

export type CreateAttachmentDTO = {
  namaFile: string;
  path: string;
  mime: string;
  size: number;
  uploadedById: string;
  eventId?: string | null;
};

export interface ITicketRepository {
  // writes
  create(data: CreateTicketDTO): Promise<Ticket>;
  findContextByKode(kode: string): Promise<TicketContext | null>;
  findContextById(id: string): Promise<TicketContext | null>;
  applyStatusChange(
    id: string,
    next: TicketStatus,
    event: TicketEventInput,
    sla?: SlaPatch,
  ): Promise<void>;
  assign(id: string, assigneeId: string, event: TicketEventInput): Promise<void>;
  addEvent(id: string, event: TicketEventInput): Promise<string>;
  hasHandlerReply(ticketId: string, pelaporId: string): Promise<boolean>;
  findEventById(id: string): Promise<{ id: string; ticketId: string } | null>;
  close(
    id: string,
    data: { rating: number; ulasan: string | null },
    event: TicketEventInput,
  ): Promise<void>;
  addAttachment(ticketId: string, data: CreateAttachmentDTO): Promise<TicketAttachmentDTO>;
  countAttachments(ticketId: string): Promise<number>;
  findAttachmentById(id: string): Promise<AttachmentRecord | null>;
  update(id: string, data: UpdateTicketDTO): Promise<Ticket>;
  delete(id: string): Promise<void>;

  // reads
  getDetailByKode(kode: string): Promise<TicketDetailDTO | null>;
  listMine(userId: string, filter?: TicketMineFilter): Promise<TicketRowDTO[]>;
  listInbox(
    bidangId: string | null,
    filter?: TicketInboxFilter,
  ): Promise<PaginatedResult<TicketRowDTO>>;
  countMyActive(userId: string): Promise<number>;
  countInboxOpen(bidangId: string | null): Promise<number>;
  inboxStats(bidangId: string | null): Promise<InboxStats>;
  analyticsOverview(bidangId: string | null): Promise<AnalyticsOverview>;
  monthlyReport(bidangId: string | null, range: { start: Date; end: Date }): Promise<MonthlyReport>;
}

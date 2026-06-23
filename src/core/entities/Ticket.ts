import type { Priority, TicketStatus, TicketVisibility } from "@/core/entities/enums";
import { ValidationError } from "@/core/errors";

// Ticket — the central aggregate. Carries the status state-machine as the
// single source of truth for which transitions are legal. Display/read shapes
// live separately as read models in the repository interface.

export type TicketProps = {
  id: string;
  kode: string;
  judul: string;
  deskripsi: string;
  prioritas: Priority;
  status: TicketStatus;
  visibilitas: TicketVisibility;
  lokasi: string | null;
  rating: number | null;
  ulasan: string | null;
  views: number;
  kategoriId: string;
  pelaporId: string;
  assigneeId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// Admin-driven forward transitions. Owner-driven close (SELESAI→DITUTUP) is
// handled by closeWithRating, not this table.
const NEXT_STATUS: Partial<Record<TicketStatus, TicketStatus[]>> = {
  BARU: ["DIPROSES", "TERTUNDA"],
  DIPROSES: ["SELESAI", "TERTUNDA"],
  TERTUNDA: ["DIPROSES"],
};

const STATUS_LABEL: Record<TicketStatus, string> = {
  BARU: "Baru",
  DIPROSES: "Diproses",
  TERTUNDA: "Tertunda",
  SELESAI: "Selesai",
  DITUTUP: "Ditutup",
};

export class Ticket {
  private constructor(private readonly props: TicketProps) {}

  static create(props: TicketProps): Ticket {
    const entity = new Ticket(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (this.props.judul.trim().length < 5)
      throw new ValidationError("Judul minimal 5 karakter.");
    if (this.props.deskripsi.trim().length < 15)
      throw new ValidationError("Deskripsi minimal 15 karakter.");
    if (this.props.rating !== null && (this.props.rating < 1 || this.props.rating > 5))
      throw new ValidationError("Rating harus 1–5.");
  }

  // ── Domain rules (pure, usable without a hydrated entity) ──────────────────
  static canChangeStatus(from: TicketStatus, to: TicketStatus): boolean {
    return (NEXT_STATUS[from] ?? []).includes(to);
  }

  static statusLabel(status: TicketStatus): string {
    return STATUS_LABEL[status];
  }

  // ── Instance transitions (return new immutable instances) ──────────────────
  changeStatus(next: TicketStatus): Ticket {
    if (!Ticket.canChangeStatus(this.props.status, next))
      throw new ValidationError("Transisi status tidak valid.");
    return Ticket.create({ ...this.props, status: next, updatedAt: new Date() });
  }

  assignTo(userId: string): Ticket {
    if (this.props.assigneeId) throw new ValidationError("Tiket sudah ditugaskan.");
    return Ticket.create({ ...this.props, assigneeId: userId, updatedAt: new Date() });
  }

  closeWithRating(rating: number, ulasan: string | null): Ticket {
    if (this.props.status !== "SELESAI")
      throw new ValidationError("Tiket belum diselesaikan admin.");
    return Ticket.create({
      ...this.props,
      status: "DITUTUP",
      rating,
      ulasan,
      updatedAt: new Date(),
    });
  }

  get id(): string {
    return this.props.id;
  }
  get kode(): string {
    return this.props.kode;
  }
  get status(): TicketStatus {
    return this.props.status;
  }
  get pelaporId(): string {
    return this.props.pelaporId;
  }
  get assigneeId(): string | null {
    return this.props.assigneeId;
  }

  toJSON(): TicketProps {
    return { ...this.props };
  }
}

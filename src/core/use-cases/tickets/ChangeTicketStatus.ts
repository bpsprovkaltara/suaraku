import type { Actor } from "@/core/auth/Actor";
import type { TicketStatus } from "@/core/entities/enums";
import { Ticket } from "@/core/entities/Ticket";
import { AuthorizationError, NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { slaSaatStatusBerubah } from "@/core/services/tickets/sla-policy";
import { canHandleTicket } from "@/core/services/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

export class ChangeTicketStatus {
  constructor(
    private readonly repo: ITicketRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(
    actor: Actor,
    kode: string,
    next: TicketStatus,
  ): Promise<Result<void, DomainError>> {
    const ticket = await this.repo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));
    if (!canHandleTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak berwenang."));
    if (!Ticket.canChangeStatus(ticket.status, next))
      return err(new ValidationError("Transisi status tidak valid."));

    // Petugas wajib memberi jawaban kepada pelapor sebelum menandai selesai.
    if (next === "SELESAI" && !(await this.repo.hasHandlerReply(ticket.id, ticket.pelaporId)))
      return err(
        new ValidationError("Berikan jawaban kepada pelapor sebelum menandai selesai."),
      );

    await this.repo.applyStatusChange(
      ticket.id,
      next,
      {
        tipe: "STATUS",
        teks: `Status diubah menjadi ${Ticket.statusLabel(next)}.`,
        userId: actor.id,
      },
      slaSaatStatusBerubah(ticket, next, this.now()),
    );
    return ok(undefined);
  }
}

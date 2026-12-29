import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { canHandleTicket } from "@/core/services/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

export class AddTicketReply {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(
    actor: Actor,
    kode: string,
    teks: string,
  ): Promise<Result<{ eventId: string; ticketId: string }, DomainError>> {
    const body = teks.trim();
    if (!body) return err(new ValidationError("Balasan tidak boleh kosong."));

    const ticket = await this.repo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));

    const isOwner = ticket.pelaporId === actor.id;
    if (!isOwner && !canHandleTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak berwenang."));
    if (ticket.status === "DITUTUP") return err(new ConflictError("Tiket sudah ditutup."));

    const eventId = await this.repo.addEvent(ticket.id, {
      tipe: "KOMENTAR",
      teks: body,
      userId: actor.id,
    });
    return ok({ eventId, ticketId: ticket.id });
  }
}

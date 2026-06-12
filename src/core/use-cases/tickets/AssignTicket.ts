import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, ConflictError, NotFoundError, type DomainError } from "@/core/errors";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { canHandleTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

// Assigns the ticket to the acting handler ("assign to me").
export class AssignTicket {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(actor: Actor, kode: string): Promise<Result<void, DomainError>> {
    const ticket = await this.repo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));
    if (!canHandleTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak berwenang."));
    if (ticket.assigneeId) return err(new ConflictError("Tiket sudah ditugaskan."));

    await this.repo.assign(ticket.id, actor.id, {
      tipe: "STATUS",
      teks: `Tiket ditugaskan kepada ${actor.name ?? "admin"}.`,
      userId: actor.id,
    });
    return ok(undefined);
  }
}

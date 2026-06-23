import type { Actor } from "@/core/auth/Actor";
import type { ForumComment } from "@/core/entities/ForumComment";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IForumRepository } from "@/core/repositories/IForumRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { canDiscussTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

export class AddForumComment {
  constructor(
    private readonly repo: IForumRepository,
    private readonly ticketRepo: ITicketRepository,
  ) {}

  async execute(actor: Actor, kode: string, teks: string): Promise<Result<ForumComment, DomainError>> {
    const body = teks.trim();
    if (!body) return err(new ValidationError("Komentar tidak boleh kosong."));

    const ticket = await this.ticketRepo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));

    if (!canDiscussTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak berwenang."));
    if (ticket.status === "DITUTUP") return err(new ConflictError("Tiket sudah ditutup."));

    return ok(await this.repo.addComment({ ticketId: ticket.id, userId: actor.id, teks: body }));
  }
}

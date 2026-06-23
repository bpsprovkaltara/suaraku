import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, NotFoundError, type DomainError } from "@/core/errors";
import type { ForumCommentDTO, IForumRepository } from "@/core/repositories/IForumRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { canViewTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

export class ListForumComments {
  constructor(
    private readonly repo: IForumRepository,
    private readonly ticketRepo: ITicketRepository,
  ) {}

  async execute(actor: Actor, kode: string): Promise<Result<ForumCommentDTO[], DomainError>> {
    const ticket = await this.ticketRepo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));
    if (!canViewTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak memiliki akses untuk melihat tiket ini."));
    return ok(await this.repo.listComments(ticket.id, actor.id));
  }
}

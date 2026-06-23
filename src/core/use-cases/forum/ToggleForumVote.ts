import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, NotFoundError, type DomainError } from "@/core/errors";
import type { IForumRepository, VoteResult } from "@/core/repositories/IForumRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { canDiscussTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

// Toggles the actor's vote on either a thread (ticket) or a comment.
export class ToggleForumVote {
  constructor(
    private readonly repo: IForumRepository,
    private readonly ticketRepo: ITicketRepository,
  ) {}

  async onThread(actor: Actor, kode: string): Promise<Result<VoteResult, DomainError>> {
    const ticket = await this.ticketRepo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));
    if (!canDiscussTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak berwenang."));
    return ok(await this.repo.toggleThreadVote(actor.id, ticket.id));
  }

  async onComment(actor: Actor, commentId: string): Promise<Result<VoteResult, DomainError>> {
    const comment = await this.repo.findCommentContext(commentId);
    if (!comment) return err(new NotFoundError("Komentar tidak ditemukan."));
    return ok(await this.repo.toggleCommentVote(actor.id, commentId));
  }
}

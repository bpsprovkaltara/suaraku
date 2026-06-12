import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, NotFoundError, type DomainError } from "@/core/errors";
import type { ForumCommentContext, IForumRepository } from "@/core/repositories/IForumRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { canHandleTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

// Toggle a comment as the accepted solution. Only the ticket's handler or its
// reporter may decide.
export class MarkCommentSolution {
  constructor(
    private readonly repo: IForumRepository,
    private readonly ticketRepo: ITicketRepository,
  ) {}

  async execute(
    actor: Actor,
    commentId: string,
    solusi: boolean,
  ): Promise<Result<ForumCommentContext, DomainError>> {
    const comment = await this.repo.findCommentContext(commentId);
    if (!comment) return err(new NotFoundError("Komentar tidak ditemukan."));

    const ticket = await this.ticketRepo.findContextById(comment.ticketId);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));

    const isOwner = ticket.pelaporId === actor.id;
    if (!isOwner && !canHandleTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak berwenang."));

    await this.repo.setSolution(commentId, solusi);
    return ok({ ...comment, solusi });
  }
}

import { NotFoundError, type DomainError } from "@/core/errors";
import type { ForumCommentDTO, IForumRepository } from "@/core/repositories/IForumRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class ListForumComments {
  constructor(
    private readonly repo: IForumRepository,
    private readonly ticketRepo: ITicketRepository,
  ) {}

  async execute(kode: string, viewerId: string): Promise<Result<ForumCommentDTO[], DomainError>> {
    const ticket = await this.ticketRepo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));
    return ok(await this.repo.listComments(ticket.id, viewerId));
  }
}

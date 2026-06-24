import type { Actor } from "@/core/auth/Actor";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IAspirasiRepository } from "@/core/repositories/IAspirasiRepository";
import type { IForumRepository, VoteResult } from "@/core/repositories/IForumRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

// Toggles the actor's vote on either an aspirasi thread or a comment. Aspirasi
// is public, so any signed-in actor may vote.
export class ToggleForumVote {
  constructor(
    private readonly repo: IForumRepository,
    private readonly aspirasiRepo: IAspirasiRepository,
  ) {}

  async onThread(actor: Actor, kode: string): Promise<Result<VoteResult, DomainError>> {
    const aspirasi = await this.aspirasiRepo.findContextByKode(kode);
    if (!aspirasi) return err(new NotFoundError("Aspirasi tidak ditemukan."));
    return ok(await this.repo.toggleThreadVote(actor.id, aspirasi.id));
  }

  async onComment(actor: Actor, commentId: string): Promise<Result<VoteResult, DomainError>> {
    const comment = await this.repo.findCommentContext(commentId);
    if (!comment) return err(new NotFoundError("Komentar tidak ditemukan."));
    return ok(await this.repo.toggleCommentVote(actor.id, commentId));
  }
}

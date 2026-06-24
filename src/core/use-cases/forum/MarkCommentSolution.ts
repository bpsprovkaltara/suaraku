import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, NotFoundError, type DomainError } from "@/core/errors";
import type { IAspirasiRepository } from "@/core/repositories/IAspirasiRepository";
import type { ForumCommentContext, IForumRepository } from "@/core/repositories/IForumRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

// Toggle a comment as the accepted solution. Only the aspirasi author (pelapor)
// may decide.
export class MarkCommentSolution {
  constructor(
    private readonly repo: IForumRepository,
    private readonly aspirasiRepo: IAspirasiRepository,
  ) {}

  async execute(
    actor: Actor,
    commentId: string,
    solusi: boolean,
  ): Promise<Result<ForumCommentContext, DomainError>> {
    const comment = await this.repo.findCommentContext(commentId);
    if (!comment) return err(new NotFoundError("Komentar tidak ditemukan."));

    const aspirasi = await this.aspirasiRepo.findContextById(comment.aspirasiId);
    if (!aspirasi) return err(new NotFoundError("Aspirasi tidak ditemukan."));

    if (aspirasi.pelaporId !== actor.id)
      return err(new AuthorizationError("Hanya pembuat aspirasi yang dapat menandai solusi."));

    await this.repo.setSolution(commentId, solusi);
    return ok({ ...comment, solusi });
  }
}

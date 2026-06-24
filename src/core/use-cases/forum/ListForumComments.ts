import type { Actor } from "@/core/auth/Actor";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IAspirasiRepository } from "@/core/repositories/IAspirasiRepository";
import type { ForumCommentDTO, IForumRepository } from "@/core/repositories/IForumRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

// Aspirasi is public: any signed-in actor may read its discussion.
export class ListForumComments {
  constructor(
    private readonly repo: IForumRepository,
    private readonly aspirasiRepo: IAspirasiRepository,
  ) {}

  async execute(actor: Actor, kode: string): Promise<Result<ForumCommentDTO[], DomainError>> {
    const aspirasi = await this.aspirasiRepo.findContextByKode(kode);
    if (!aspirasi) return err(new NotFoundError("Aspirasi tidak ditemukan."));
    return ok(await this.repo.listComments(aspirasi.id, actor.id));
  }
}

import type { Actor } from "@/core/auth/Actor";
import type { ForumComment } from "@/core/entities/ForumComment";
import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IAspirasiRepository } from "@/core/repositories/IAspirasiRepository";
import type { IForumRepository } from "@/core/repositories/IForumRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

// Aspirasi is a public board: any signed-in actor may comment.
export class AddForumComment {
  constructor(
    private readonly repo: IForumRepository,
    private readonly aspirasiRepo: IAspirasiRepository,
  ) {}

  async execute(actor: Actor, kode: string, teks: string): Promise<Result<ForumComment, DomainError>> {
    const body = teks.trim();
    if (!body) return err(new ValidationError("Komentar tidak boleh kosong."));

    const aspirasi = await this.aspirasiRepo.findContextByKode(kode);
    if (!aspirasi) return err(new NotFoundError("Aspirasi tidak ditemukan."));

    return ok(await this.repo.addComment({ aspirasiId: aspirasi.id, userId: actor.id, teks: body }));
  }
}

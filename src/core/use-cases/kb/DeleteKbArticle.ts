import { NotFoundError, type DomainError } from "@/core/errors";
import type { IKbArticleRepository } from "@/core/repositories/IKbArticleRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class DeleteKbArticle {
  constructor(private readonly repo: IKbArticleRepository) {}

  async execute(id: string): Promise<Result<void, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Artikel tidak ditemukan."));
    await this.repo.delete(id);
    return ok(undefined);
  }
}

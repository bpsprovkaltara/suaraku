import type { KbArticle } from "@/core/entities/KbArticle";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IKbArticleRepository } from "@/core/repositories/IKbArticleRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class GetKbArticle {
  constructor(private readonly repo: IKbArticleRepository) {}

  async execute(id: string): Promise<Result<KbArticle, DomainError>> {
    const article = await this.repo.findById(id);
    if (!article) return err(new NotFoundError("Artikel tidak ditemukan."));
    return ok(article);
  }
}

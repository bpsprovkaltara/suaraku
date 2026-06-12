import type { KbArticle } from "@/core/entities/KbArticle";
import type { DomainError } from "@/core/errors";
import type { IKbArticleRepository, KbArticleFilter } from "@/core/repositories/IKbArticleRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListKbArticles {
  constructor(private readonly repo: IKbArticleRepository) {}

  async execute(filter?: KbArticleFilter): Promise<Result<KbArticle[], DomainError>> {
    return ok(await this.repo.list(filter));
  }
}

import type { KbArticle } from "@/core/entities/KbArticle";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IKbArticleRepository, UpdateKbArticleDTO } from "@/core/repositories/IKbArticleRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class UpdateKbArticle {
  constructor(private readonly repo: IKbArticleRepository) {}

  async execute(id: string, data: UpdateKbArticleDTO): Promise<Result<KbArticle, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Artikel tidak ditemukan."));
    current.update(data);
    return ok(await this.repo.update(id, data));
  }
}

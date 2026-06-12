import type { KbArticle } from "@/core/entities/KbArticle";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IKategoriRepository } from "@/core/repositories/IKategoriRepository";
import type { CreateKbArticleDTO, IKbArticleRepository } from "@/core/repositories/IKbArticleRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class CreateKbArticle {
  constructor(
    private readonly repo: IKbArticleRepository,
    private readonly kategoriRepo: IKategoriRepository,
  ) {}

  async execute(data: CreateKbArticleDTO): Promise<Result<KbArticle, DomainError>> {
    const kategori = await this.kategoriRepo.findById(data.kategoriId);
    if (!kategori) return err(new NotFoundError("Kategori tidak ditemukan."));
    return ok(await this.repo.create(data));
  }
}

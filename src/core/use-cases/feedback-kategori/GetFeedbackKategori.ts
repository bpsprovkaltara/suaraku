import type { FeedbackKategori } from "@/core/entities/FeedbackKategori";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IFeedbackKategoriRepository } from "@/core/repositories/IFeedbackKategoriRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class GetFeedbackKategori {
  constructor(private readonly repo: IFeedbackKategoriRepository) {}

  async execute(id: string): Promise<Result<FeedbackKategori, DomainError>> {
    const kategori = await this.repo.findById(id);
    if (!kategori) return err(new NotFoundError("Kategori tidak ditemukan."));
    return ok(kategori);
  }
}

import type { FeedbackKategori } from "@/core/entities/FeedbackKategori";
import { ConflictError, NotFoundError, type DomainError } from "@/core/errors";
import type {
  IFeedbackKategoriRepository,
  UpdateFeedbackKategoriDTO,
} from "@/core/repositories/IFeedbackKategoriRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class UpdateFeedbackKategori {
  constructor(private readonly repo: IFeedbackKategoriRepository) {}

  async execute(id: string, data: UpdateFeedbackKategoriDTO): Promise<Result<FeedbackKategori, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Kategori tidak ditemukan."));

    if (data.slug && data.slug !== current.slug) {
      const clash = await this.repo.findBySlug(data.slug);
      if (clash) return err(new ConflictError(`Slug "${data.slug}" sudah dipakai.`));
    }

    current.update(data);
    return ok(await this.repo.update(id, data));
  }
}

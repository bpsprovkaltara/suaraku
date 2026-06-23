import type { FeedbackKategori } from "@/core/entities/FeedbackKategori";
import { ConflictError, type DomainError } from "@/core/errors";
import type {
  CreateFeedbackKategoriDTO,
  IFeedbackKategoriRepository,
} from "@/core/repositories/IFeedbackKategoriRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class CreateFeedbackKategori {
  constructor(private readonly repo: IFeedbackKategoriRepository) {}

  async execute(data: CreateFeedbackKategoriDTO): Promise<Result<FeedbackKategori, DomainError>> {
    const clash = await this.repo.findBySlug(data.slug);
    if (clash) return err(new ConflictError(`Slug "${data.slug}" sudah dipakai.`));

    return ok(await this.repo.create(data));
  }
}

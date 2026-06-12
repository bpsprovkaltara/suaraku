import type { Bidang } from "@/core/entities/Bidang";
import { ConflictError, NotFoundError, type DomainError } from "@/core/errors";
import type { IBidangRepository, UpdateBidangDTO } from "@/core/repositories/IBidangRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class UpdateBidang {
  constructor(private readonly repo: IBidangRepository) {}

  async execute(id: string, data: UpdateBidangDTO): Promise<Result<Bidang, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Bidang tidak ditemukan."));

    if (data.slug && data.slug !== current.slug) {
      const clash = await this.repo.findBySlug(data.slug);
      if (clash) return err(new ConflictError(`Slug "${data.slug}" sudah dipakai.`));
    }

    // Validate invariants through the entity before persisting.
    current.update(data);
    return ok(await this.repo.update(id, data));
  }
}

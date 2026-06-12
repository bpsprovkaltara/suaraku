import { NotFoundError, type DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class DeleteBidang {
  constructor(private readonly repo: IBidangRepository) {}

  async execute(id: string): Promise<Result<void, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Bidang tidak ditemukan."));
    await this.repo.delete(id);
    return ok(undefined);
  }
}

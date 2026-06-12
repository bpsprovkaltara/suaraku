import type { Bidang } from "@/core/entities/Bidang";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class GetBidang {
  constructor(private readonly repo: IBidangRepository) {}

  async execute(id: string): Promise<Result<Bidang, DomainError>> {
    const bidang = await this.repo.findById(id);
    if (!bidang) return err(new NotFoundError("Bidang tidak ditemukan."));
    return ok(bidang);
  }
}

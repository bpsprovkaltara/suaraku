import type { Bidang } from "@/core/entities/Bidang";
import type { DomainError } from "@/core/errors";
import type { BidangFilter, IBidangRepository } from "@/core/repositories/IBidangRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListBidang {
  constructor(private readonly repo: IBidangRepository) {}

  async execute(filter?: BidangFilter): Promise<Result<Bidang[], DomainError>> {
    return ok(await this.repo.list(filter));
  }
}

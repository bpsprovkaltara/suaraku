import type { DomainError } from "@/core/errors";
import type { IKategoriRepository, KategoriOptionDTO } from "@/core/repositories/IKategoriRepository";
import { ok, type Result } from "@/shared-kernel/result";

// Active categories enriched with handling-bidang display fields (create wizard).
export class ListKategoriOptions {
  constructor(private readonly repo: IKategoriRepository) {}

  async execute(): Promise<Result<KategoriOptionDTO[], DomainError>> {
    return ok(await this.repo.listOptions());
  }
}

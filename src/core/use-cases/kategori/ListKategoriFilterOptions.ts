import type { DomainError } from "@/core/errors";
import type {
  IKategoriRepository,
  KategoriFilterOptionDTO,
} from "@/core/repositories/IKategoriRepository";
import { ok, type Result } from "@/shared-kernel/result";

// Lightweight slug/label options for the inbox category filter (bidang-scoped).
export class ListKategoriFilterOptions {
  constructor(private readonly repo: IKategoriRepository) {}

  async execute(bidangId: string | null): Promise<Result<KategoriFilterOptionDTO[], DomainError>> {
    return ok(await this.repo.listFilterOptions(bidangId));
  }
}

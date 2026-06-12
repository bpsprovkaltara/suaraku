import type { Kategori } from "@/core/entities/Kategori";
import type { DomainError } from "@/core/errors";
import type { IKategoriRepository, KategoriFilter } from "@/core/repositories/IKategoriRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListKategori {
  constructor(private readonly repo: IKategoriRepository) {}

  async execute(filter?: KategoriFilter): Promise<Result<Kategori[], DomainError>> {
    return ok(await this.repo.list(filter));
  }
}

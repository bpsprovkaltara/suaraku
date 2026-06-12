import { NotFoundError, type DomainError } from "@/core/errors";
import type { IKategoriRepository } from "@/core/repositories/IKategoriRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class DeleteKategori {
  constructor(private readonly repo: IKategoriRepository) {}

  async execute(id: string): Promise<Result<void, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Kategori tidak ditemukan."));
    await this.repo.delete(id);
    return ok(undefined);
  }
}

import type { Kategori } from "@/core/entities/Kategori";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IKategoriRepository } from "@/core/repositories/IKategoriRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class GetKategori {
  constructor(private readonly repo: IKategoriRepository) {}

  async execute(id: string): Promise<Result<Kategori, DomainError>> {
    const kategori = await this.repo.findById(id);
    if (!kategori) return err(new NotFoundError("Kategori tidak ditemukan."));
    return ok(kategori);
  }
}

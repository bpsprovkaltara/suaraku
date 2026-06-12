import type { Kategori } from "@/core/entities/Kategori";
import { ConflictError, NotFoundError, type DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { IKategoriRepository, UpdateKategoriDTO } from "@/core/repositories/IKategoriRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class UpdateKategori {
  constructor(
    private readonly repo: IKategoriRepository,
    private readonly bidangRepo: IBidangRepository,
  ) {}

  async execute(id: string, data: UpdateKategoriDTO): Promise<Result<Kategori, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Kategori tidak ditemukan."));

    if (data.bidangId && data.bidangId !== current.bidangId) {
      const bidang = await this.bidangRepo.findById(data.bidangId);
      if (!bidang) return err(new NotFoundError("Bidang penanggung jawab tidak ditemukan."));
    }

    if (data.slug && data.slug !== current.slug) {
      const clash = await this.repo.findBySlug(data.slug);
      if (clash) return err(new ConflictError(`Slug "${data.slug}" sudah dipakai.`));
    }

    current.update(data);
    return ok(await this.repo.update(id, data));
  }
}

import type { Kategori } from "@/core/entities/Kategori";
import { ConflictError, NotFoundError, type DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { CreateKategoriDTO, IKategoriRepository } from "@/core/repositories/IKategoriRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class CreateKategori {
  constructor(
    private readonly repo: IKategoriRepository,
    private readonly bidangRepo: IBidangRepository,
  ) {}

  async execute(data: CreateKategoriDTO): Promise<Result<Kategori, DomainError>> {
    const bidang = await this.bidangRepo.findById(data.bidangId);
    if (!bidang) return err(new NotFoundError("Bidang penanggung jawab tidak ditemukan."));

    const clash = await this.repo.findBySlug(data.slug);
    if (clash) return err(new ConflictError(`Slug "${data.slug}" sudah dipakai.`));

    return ok(await this.repo.create(data));
  }
}

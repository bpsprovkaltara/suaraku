import type { Bidang } from "@/core/entities/Bidang";
import { ConflictError } from "@/core/errors";
import type { CreateBidangDTO, IBidangRepository } from "@/core/repositories/IBidangRepository";
import { err, ok, type Result } from "@/shared-kernel/result";
import type { DomainError } from "@/core/errors";

export class CreateBidang {
  constructor(private readonly repo: IBidangRepository) {}

  async execute(data: CreateBidangDTO): Promise<Result<Bidang, DomainError>> {
    const existing = await this.repo.findBySlug(data.slug);
    if (existing) return err(new ConflictError(`Slug "${data.slug}" sudah dipakai.`));
    return ok(await this.repo.create(data));
  }
}

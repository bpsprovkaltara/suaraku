import type { Aspirasi } from "@/core/entities/Aspirasi";
import type { DomainError } from "@/core/errors";
import type { IAspirasiRepository } from "@/core/repositories/IAspirasiRepository";
import { ok, type Result } from "@/shared-kernel/result";

export type CreateAspirasiInput = {
  judul: string;
  deskripsi: string;
  lokasi?: string | null;
  pelaporId: string;
};

export class CreateAspirasi {
  constructor(private readonly repo: IAspirasiRepository) {}

  async execute(input: CreateAspirasiInput): Promise<Result<Aspirasi, DomainError>> {
    const aspirasi = await this.repo.create({
      judul: input.judul,
      deskripsi: input.deskripsi,
      lokasi: input.lokasi ?? null,
      pelaporId: input.pelaporId,
    });
    return ok(aspirasi);
  }
}

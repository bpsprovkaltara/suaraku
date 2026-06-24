import { NotFoundError, type DomainError } from "@/core/errors";
import type { AspirasiDetailDTO, IAspirasiRepository } from "@/core/repositories/IAspirasiRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

// Aspirasi is a public board post: any signed-in actor may read it. The session
// gate at the route is enough; no row-level authz here.
export class GetAspirasiDetail {
  constructor(private readonly repo: IAspirasiRepository) {}

  async execute(kode: string): Promise<Result<AspirasiDetailDTO, DomainError>> {
    const detail = await this.repo.getDetailByKode(kode);
    if (!detail) return err(new NotFoundError("Aspirasi tidak ditemukan."));
    return ok(detail);
  }
}

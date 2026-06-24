import type { Actor } from "@/core/auth/Actor";
import type { Aspirasi } from "@/core/entities/Aspirasi";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
  type DomainError,
} from "@/core/errors";
import type { IAspirasiRepository, UpdateAspirasiDTO } from "@/core/repositories/IAspirasiRepository";
import { canEditAspirasi } from "@/core/use-cases/aspirasi/aspirasi-authorization";
import { isWithinEditWindow } from "@/core/use-cases/edit-window";
import { err, ok, type Result } from "@/shared-kernel/result";

export class UpdateAspirasi {
  constructor(private readonly repo: IAspirasiRepository) {}

  async execute(
    actor: Actor,
    kode: string,
    data: UpdateAspirasiDTO,
  ): Promise<Result<Aspirasi, DomainError>> {
    const context = await this.repo.findContextByKode(kode);
    if (!context) return err(new NotFoundError("Aspirasi tidak ditemukan."));

    if (context.pelaporId !== actor.id)
      return err(new AuthorizationError("Hanya pembuat aspirasi yang dapat mengubahnya."));
    if (!isWithinEditWindow(context.createdAt))
      return err(new ConflictError("Aspirasi sudah melewati batas 24 jam dan tidak dapat diubah."));
    if (!canEditAspirasi(actor, context))
      return err(new AuthorizationError("Anda tidak berwenang mengubah aspirasi ini."));

    return ok(await this.repo.update(context.id, data));
  }
}

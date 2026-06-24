import type { Actor } from "@/core/auth/Actor";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
  type DomainError,
} from "@/core/errors";
import type { IAspirasiRepository } from "@/core/repositories/IAspirasiRepository";
import { canDeleteAspirasi } from "@/core/use-cases/aspirasi/aspirasi-authorization";
import { isWithinEditWindow } from "@/core/use-cases/edit-window";
import { err, ok, type Result } from "@/shared-kernel/result";

export class DeleteAspirasi {
  constructor(private readonly repo: IAspirasiRepository) {}

  async execute(actor: Actor, kode: string): Promise<Result<void, DomainError>> {
    const context = await this.repo.findContextByKode(kode);
    if (!context) return err(new NotFoundError("Aspirasi tidak ditemukan."));

    if (context.pelaporId !== actor.id)
      return err(new AuthorizationError("Hanya pembuat aspirasi yang dapat menghapusnya."));
    if (!isWithinEditWindow(context.createdAt))
      return err(new ConflictError("Aspirasi sudah melewati batas 24 jam dan tidak dapat dihapus."));
    if (!canDeleteAspirasi(actor, context))
      return err(new AuthorizationError("Anda tidak berwenang menghapus aspirasi ini."));

    await this.repo.delete(context.id);
    return ok(undefined);
  }
}

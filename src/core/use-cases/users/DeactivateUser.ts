import type { User } from "@/core/entities/User";
import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

// "Delete" for users is a deactivation: accounts own tickets/events, so the
// row is kept (aktif=false) to preserve referential history.
export class DeactivateUser {
  constructor(private readonly repo: IUserRepository) {}

  async execute(id: string, actorId?: string): Promise<Result<User, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Pengguna tidak ditemukan."));

    if (actorId === id)
      return err(new ValidationError("Anda tidak dapat menonaktifkan akun Anda sendiri."));

    if (current.role === "SUPERADMIN") {
      const supers = await this.repo.list({ role: "SUPERADMIN", aktif: true });
      if (supers.length <= 1)
        return err(new ValidationError("Minimal harus ada satu Super Admin aktif."));
    }

    return ok(await this.repo.update(id, { aktif: false }));
  }
}

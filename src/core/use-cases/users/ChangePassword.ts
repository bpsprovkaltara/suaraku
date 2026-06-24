import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IPasswordHasher } from "@/core/services/IPasswordHasher";
import { err, ok, type Result } from "@/shared-kernel/result";

export class ChangePassword {
  constructor(
    private readonly repo: IUserRepository,
    private readonly hasher: IPasswordHasher,
  ) {}

  async execute(
    actorId: string,
    input: { currentPassword: string; newPassword: string },
  ): Promise<Result<void, DomainError>> {
    const user = await this.repo.findById(actorId);
    if (!user) return err(new NotFoundError("Pengguna tidak ditemukan."));

    const valid = await this.hasher.verify(input.currentPassword, user.passwordHash);
    if (!valid) return err(new ValidationError("Kata sandi saat ini salah."));

    if (input.newPassword.length < 8)
      return err(new ValidationError("Kata sandi minimal 8 karakter."));

    if (input.newPassword === input.currentPassword)
      return err(new ValidationError("Kata sandi baru harus berbeda dari yang lama."));

    await this.repo.update(actorId, {
      passwordHash: await this.hasher.hash(input.newPassword),
      mustChangePassword: false,
    });

    return ok(undefined);
  }
}

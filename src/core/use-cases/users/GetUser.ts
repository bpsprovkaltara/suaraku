import type { User } from "@/core/entities/User";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class GetUser {
  constructor(private readonly repo: IUserRepository) {}

  async execute(id: string): Promise<Result<User, DomainError>> {
    const user = await this.repo.findById(id);
    if (!user) return err(new NotFoundError("Pengguna tidak ditemukan."));
    return ok(user);
  }
}

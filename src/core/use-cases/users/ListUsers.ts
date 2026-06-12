import type { User } from "@/core/entities/User";
import type { DomainError } from "@/core/errors";
import type { IUserRepository, UserFilter } from "@/core/repositories/IUserRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListUsers {
  constructor(private readonly repo: IUserRepository) {}

  async execute(filter?: UserFilter): Promise<Result<User[], DomainError>> {
    return ok(await this.repo.list(filter));
  }
}

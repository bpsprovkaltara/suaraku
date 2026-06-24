import type { DomainError } from "@/core/errors";
import type {
  AspirasiListFilter,
  AspirasiRowDTO,
  IAspirasiRepository,
} from "@/core/repositories/IAspirasiRepository";
import type { PaginatedResult } from "@/core/repositories/ITicketRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListAspirasi {
  constructor(private readonly repo: IAspirasiRepository) {}

  async execute(
    filter?: AspirasiListFilter,
  ): Promise<Result<PaginatedResult<AspirasiRowDTO>, DomainError>> {
    return ok(await this.repo.list(filter));
  }
}

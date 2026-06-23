import type { DomainError } from "@/core/errors";
import type {
  ITicketRepository,
  PaginatedResult,
  TicketInboxFilter,
  TicketRowDTO,
} from "@/core/repositories/ITicketRepository";
import { ok, type Result } from "@/shared-kernel/result";

// Open board: every PUBLIK ticket across all bidang, readable by any signed-in
// actor. No scope — visibility is the gate, applied in the repository.
export class ListPublicTickets {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(
    filter?: TicketInboxFilter,
  ): Promise<Result<PaginatedResult<TicketRowDTO>, DomainError>> {
    return ok(await this.repo.listPublic(filter));
  }
}

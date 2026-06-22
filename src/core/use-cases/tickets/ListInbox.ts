import type { DomainError } from "@/core/errors";
import type {
  ITicketRepository,
  PaginatedResult,
  TicketInboxFilter,
  TicketRowDTO,
} from "@/core/repositories/ITicketRepository";
import { ok, type Result } from "@/shared-kernel/result";

// Scope is resolved by the caller via inboxScopeFor(actor): null = all bidang.
export class ListInbox {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(
    bidangId: string | null,
    filter?: TicketInboxFilter,
  ): Promise<Result<PaginatedResult<TicketRowDTO>, DomainError>> {
    return ok(await this.repo.listInbox(bidangId, filter));
  }
}

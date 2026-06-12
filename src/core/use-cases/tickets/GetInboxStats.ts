import type { DomainError } from "@/core/errors";
import type { InboxStats, ITicketRepository } from "@/core/repositories/ITicketRepository";
import { ok, type Result } from "@/shared-kernel/result";

// Scope is resolved by the caller via inboxScopeFor(actor): null = all bidang.
export class GetInboxStats {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(bidangId: string | null): Promise<Result<InboxStats, DomainError>> {
    return ok(await this.repo.inboxStats(bidangId));
  }
}

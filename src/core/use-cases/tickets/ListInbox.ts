import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, type DomainError } from "@/core/errors";
import type {
  ITicketRepository,
  PaginatedResult,
  TicketInboxFilter,
  TicketRowDTO,
} from "@/core/repositories/ITicketRepository";
import { canAccessInbox, inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

export class ListInbox {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(
    actor: Actor,
    filter?: TicketInboxFilter,
  ): Promise<Result<PaginatedResult<TicketRowDTO>, DomainError>> {
    if (!canAccessInbox(actor)) {
      return err(new AuthorizationError("Anda tidak memiliki akses kotak masuk."));
    }
    return ok(await this.repo.listInbox(inboxScopeFor(actor), filter));
  }
}

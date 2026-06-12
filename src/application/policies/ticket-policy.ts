// Application-level policy wrappers around the pure core authorization rules.
// Route handlers / actions can call these to fail fast with an AppError before
// invoking a use case (the use case still re-checks — defense in depth).

import { AuthorizationError } from "@/application/errors";
import type { Actor } from "@/core/auth/Actor";
import { canHandleTicket, inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";

export function assertCanHandleTicket(actor: Actor, ticket: { bidangId: string }): void {
  if (!canHandleTicket(actor, ticket))
    throw new AuthorizationError("Anda tidak berwenang menangani tiket ini.");
}

export { canHandleTicket, inboxScopeFor };

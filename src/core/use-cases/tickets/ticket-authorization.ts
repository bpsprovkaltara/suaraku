import type { Actor } from "@/core/auth/Actor";

// Handlers = SUPERADMIN, or an ADMIN whose bidang owns the ticket's category.
// Pure domain rule, shared by the ticket mutation use cases.
export function canHandleTicket(actor: Actor, ticket: { bidangId: string }): boolean {
  return (
    actor.role === "SUPERADMIN" ||
    (actor.role === "ADMIN" && ticket.bidangId === actor.bidangId)
  );
}

// Inbox visibility scope: an ADMIN is confined to their own bidang; everyone
// else (SUPERADMIN/PIMPINAN) sees all bidang (null = no filter).
export function inboxScopeFor(actor: Actor): string | null {
  return actor.role === "ADMIN" ? actor.bidangId : null;
}

// Read visibility for a single ticket: the reporter, any SUPERADMIN/PIMPINAN, or
// an ADMIN whose bidang owns the ticket. Single source of truth for detail authz
// so it lives in the domain rather than a route handler.
export function canViewTicket(
  actor: Actor,
  ticket: { pelaporId: string; bidangId: string },
): boolean {
  return (
    ticket.pelaporId === actor.id ||
    actor.role === "SUPERADMIN" ||
    actor.role === "PIMPINAN" ||
    (actor.role === "ADMIN" && ticket.bidangId === actor.bidangId)
  );
}

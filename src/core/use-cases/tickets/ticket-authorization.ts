import type { Actor } from "@/core/auth/Actor";
import { isWithinEditWindow } from "@/core/use-cases/edit-window";
import type { TicketDetailDTO } from "@/core/repositories/ITicketRepository";

// Handlers = SUPERADMIN, or an ADMIN/PEGAWAI scoped to the bidang that owns the
// ticket's category. A PEGAWAI is a handler only once assigned a bidang; a
// plain reporter (bidangId=null) is filtered out automatically.
// Pure domain rule, shared by the ticket mutation use cases.
export function canHandleTicket(actor: Actor, ticket: { bidangId: string }): boolean {
  return (
    actor.role === "SUPERADMIN" ||
    ((actor.role === "ADMIN" || actor.role === "PEGAWAI") &&
      actor.bidangId !== null &&
      ticket.bidangId === actor.bidangId)
  );
}

// Delegation gate: only a SUPERADMIN or the ticket's bidang ADMIN may assign a
// ticket to someone. PEGAWAI handlers can work a ticket but cannot delegate.
export function canAssignTicket(actor: Actor, ticket: { bidangId: string }): boolean {
  return (
    actor.role === "SUPERADMIN" ||
    (actor.role === "ADMIN" && ticket.bidangId === actor.bidangId)
  );
}

// May this actor open the handler inbox at all? SUPERADMIN/PIMPINAN always;
// ADMIN/PEGAWAI only when scoped to a bidang.
export function canAccessInbox(actor: Actor): boolean {
  return (
    actor.role === "SUPERADMIN" ||
    actor.role === "PIMPINAN" ||
    ((actor.role === "ADMIN" || actor.role === "PEGAWAI") && actor.bidangId !== null)
  );
}

// Inbox visibility scope: ADMIN and bidang-scoped PEGAWAI are confined to their
// own bidang; SUPERADMIN/PIMPINAN see all bidang (null = no filter).
export function inboxScopeFor(actor: Actor): string | null {
  if (actor.role === "SUPERADMIN" || actor.role === "PIMPINAN") return null;
  return actor.bidangId;
}

// Read visibility for a single ticket. Tickets are always private: the reporter,
// any SUPERADMIN/PIMPINAN, or any ADMIN/PEGAWAI whose bidang owns the ticket.
// Single source of truth for detail authz so it lives in the domain rather than a route handler.
export function canViewTicket(
  actor: Actor,
  ticket: { pelaporId: string; bidangId: string },
): boolean {
  return (
    ticket.pelaporId === actor.id ||
    actor.role === "PIMPINAN" ||
    canHandleTicket(actor, ticket)
  );
}

// Edit/delete a ticket: only the reporter, only while still unassigned, and only
// within the 24h edit window. Once an admin is assigned the report is locked.
export function canEditTicket(
  actor: Actor,
  ticket: { pelaporId: string; assigneeId: string | null; createdAt: Date },
  now: Date = new Date(),
): boolean {
  return (
    ticket.pelaporId === actor.id &&
    ticket.assigneeId === null &&
    isWithinEditWindow(ticket.createdAt, now)
  );
}

export function canDeleteTicket(
  actor: Actor,
  ticket: { pelaporId: string; assigneeId: string | null; createdAt: Date },
  now: Date = new Date(),
): boolean {
  return canEditTicket(actor, ticket, now);
}

export function redactSuperadminHistoryActors(detail: TicketDetailDTO): TicketDetailDTO {
  return {
    ...detail,
    events: detail.events.map((e) =>
      e.tipe !== "KOMENTAR" && e.user?.role === "SUPERADMIN" ? { ...e, user: null } : e,
    ),
  };
}

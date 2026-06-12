import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveCreateTicketUseCase,
  resolveListInboxUseCase,
  resolveListMyTicketsUseCase,
} from "@/application/composition/tickets";
import { createTicketSchema } from "@/shared/validations/ticket.validation";
import type { TicketInboxFilter } from "@/core/repositories/ITicketRepository";
import type { TicketStatus } from "@/core/entities/enums";
import { inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";

// GET /api/v1/tickets?scope=mine        → reporter's own tickets
// GET /api/v1/tickets?scope=inbox       → handler inbox (role-scoped to bidang)
export const GET = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const sp = req.nextUrl.searchParams;
  const scope = sp.get("scope") ?? "mine";

  if (scope === "inbox") {
    requireRoles(user, "ADMIN", "SUPERADMIN", "PIMPINAN");
    const filter: TicketInboxFilter = {
      status: (sp.get("status") as TicketStatus | null) ?? undefined,
      kategoriSlug: sp.get("kategori") ?? undefined,
    };
    const result = await resolveListInboxUseCase().execute(inboxScopeFor(user), filter);
    return ok(unwrap(result));
  }

  const result = await resolveListMyTicketsUseCase().execute(user.id);
  return ok(unwrap(result));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const data = await parseBody(req, createTicketSchema);
  const result = await resolveCreateTicketUseCase().execute({ ...data, pelaporId: user.id });
  return created(unwrap(result).toJSON());
});

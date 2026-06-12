import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveGetInboxStatsUseCase } from "@/application/composition/tickets";
import { inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";

// GET /api/v1/tickets/stats → inbox counters, role-scoped to bidang for ADMIN.
export const GET = withErrorMapping(async () => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN", "PIMPINAN");
  return ok(unwrap(await resolveGetInboxStatsUseCase().execute(inboxScopeFor(user))));
});

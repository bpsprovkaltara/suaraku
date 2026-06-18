import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveGetServiceAnalyticsUseCase } from "@/application/composition/tickets";
import { inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";

// GET /api/v1/tickets/analytics → leadership service analytics.
export const GET = withErrorMapping(async () => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN", "PIMPINAN");
  const result = await resolveGetServiceAnalyticsUseCase().execute(inboxScopeFor(user));
  return ok(unwrap(result));
});

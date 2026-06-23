import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveGetMonthlyReportUseCase } from "@/application/composition/tickets";
import { inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";

// GET /api/v1/tickets/laporan → monthly report for leadership (last full calendar month).
export const GET = withErrorMapping(async () => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN", "PIMPINAN");
  const result = await resolveGetMonthlyReportUseCase().execute(inboxScopeFor(user));
  return ok(unwrap(result));
});

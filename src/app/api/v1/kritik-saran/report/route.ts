import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveGetFeedbackReportUseCase } from "@/application/composition/anon-feedback";

// GET /api/v1/kritik-saran/report → monthly recap of anonymous kritik & saran
// (last full calendar month + MoM delta). SUPERADMIN only.
export const GET = withErrorMapping(async () => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const result = await resolveGetFeedbackReportUseCase().execute();
  return ok(unwrap(result));
});

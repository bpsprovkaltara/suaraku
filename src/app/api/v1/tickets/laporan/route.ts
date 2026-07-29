import { z } from "zod";

import {
  ok,
  parseQuery,
  requireRoles,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import { resolveGetMonthlyReportUseCase } from "@/application/composition/tickets";
import { inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";

// GET /api/v1/tickets/laporan → monthly ticketing report (SUPERADMIN/PIMPINAN).
// Without params: last full calendar month. With bulan+tahun: that explicit
// month; the current (in-progress) month is allowed, strictly-future rejected
// by the use case (→ 400).
const laporanQuerySchema = z
  .object({
    bulan: z.coerce.number().int().min(0).max(11).optional(),
    tahun: z.coerce.number().int().min(2020).max(2100).optional(),
  })
  .refine((d) => (d.bulan !== undefined) === (d.tahun !== undefined), {
    message: "bulan dan tahun harus diberikan bersamaan.",
  });

export const GET = withErrorMapping(async (req: Request) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN", "PIMPINAN");
  const q = parseQuery(new URL(req.url).searchParams, laporanQuerySchema);
  const opts =
    q.bulan !== undefined && q.tahun !== undefined
      ? { bulan: q.bulan, tahun: q.tahun }
      : undefined;
  const result = await resolveGetMonthlyReportUseCase().execute(
    inboxScopeFor(user),
    opts,
  );
  return ok(unwrap(result));
});

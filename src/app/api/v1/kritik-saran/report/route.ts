import { z } from "zod";

import {
  ok,
  parseQuery,
  requireRoles,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import { resolveGetFeedbackReportUseCase } from "@/application/composition/anon-feedback";

// GET /api/v1/kritik-saran/report → monthly recap of anonymous kritik & saran.
// Without params: last full calendar month (landing behaviour). With
// `bulan` (0–11) + `tahun`: that explicit month. SUPERADMIN only.
const reportQuerySchema = z
  .object({
    bulan: z.coerce.number().int().min(0).max(11).optional(),
    tahun: z.coerce.number().int().min(2020).max(2100).optional(),
  })
  .refine((d) => (d.bulan !== undefined) === (d.tahun !== undefined), {
    message: "bulan dan tahun harus diberikan bersamaan.",
  });

export const GET = withErrorMapping(async (req: Request) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const q = parseQuery(new URL(req.url).searchParams, reportQuerySchema);
  const opts =
    q.bulan !== undefined && q.tahun !== undefined
      ? { bulan: q.bulan, tahun: q.tahun }
      : undefined;
  const result = await resolveGetFeedbackReportUseCase().execute(opts);
  return ok(unwrap(result));
});

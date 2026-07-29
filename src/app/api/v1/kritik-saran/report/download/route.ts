import { NextResponse } from "next/server";
import { z } from "zod";

import {
  parseQuery,
  requireRoles,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import { resolveGetFeedbackReportUseCase } from "@/application/composition/anon-feedback";
import { buildFeedbackRecapCsv } from "@/interface-adapters/http/feedback-recap-csv";

// GET /api/v1/kritik-saran/report/download?bulan=&tahun= → recap CSV attachment.
// Requires an explicit month; the current (in-progress) month is allowed,
// strictly-future is rejected by the use case (→ 400). SUPERADMIN only.
// Session cookie travels with the browser request, so an anchor/programmatic
// download stays authenticated.
const downloadQuerySchema = z.object({
  bulan: z.coerce.number().int().min(0).max(11),
  tahun: z.coerce.number().int().min(2020).max(2100),
});

export const GET = withErrorMapping(async (req: Request) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const q = parseQuery(new URL(req.url).searchParams, downloadQuerySchema);
  const result = await resolveGetFeedbackReportUseCase().execute({
    bulan: q.bulan,
    tahun: q.tahun,
  });
  const { csv, filename } = buildFeedbackRecapCsv(unwrap(result));
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      // Suppress discovery/caching of the attachment body.
      "Cache-Control": "no-store",
    },
  });
});

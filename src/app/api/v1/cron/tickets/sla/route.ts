import type { NextRequest } from "next/server";

import { resolveProcessTicketSlaUseCase } from "@/application/composition/sla";
import { ok, requireCronSecret, unwrap, withErrorMapping } from "@/interface-adapters/http";

// Endpoint cron SLA tiket: peringatan mendekati tenggat, lewat tenggat (+ webhook
// SLA_TERLAMPAUI) dan pengingat ulang. Hanya menerima `x-cron-secret`
// (fail-closed) dan tidak pernah membaca cookie sesi. Aman dipanggil berulang.
export const POST = withErrorMapping(async (req: NextRequest) => {
  requireCronSecret(req);
  return ok(unwrap(await resolveProcessTicketSlaUseCase().execute()));
});

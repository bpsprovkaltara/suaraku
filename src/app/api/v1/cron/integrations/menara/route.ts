import type { NextRequest } from "next/server";

import { resolveSyncPegawaiUseCase } from "@/application/composition/menara";
import { ok, parseQuery, requireCronSecret, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { menaraCronQuerySchema } from "@/shared/validations/menara-sync.validation";

// Endpoint cron Menara (`?mode=snapshot` untuk rekonsiliasi harian): hanya menerima `x-cron-secret` (fail-closed)
// dan tidak pernah membaca cookie sesi.
export const POST = withErrorMapping(async (req: NextRequest) => {
  requireCronSecret(req);
  const { mode } = parseQuery(req.nextUrl.searchParams, menaraCronQuerySchema);
  const result = await resolveSyncPegawaiUseCase().execute({ mode, dryRun: false });
  const { conflicts, ...summary } = unwrap(result);
  return ok({ ...summary, conflictCount: conflicts.length });
});

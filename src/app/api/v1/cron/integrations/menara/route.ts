import type { NextRequest } from "next/server";

import { resolveSyncPegawaiUseCase } from "@/application/composition/menara";
import { ok, requireCronSecret, unwrap, withErrorMapping } from "@/interface-adapters/http";

// Endpoint cron incremental Menara: hanya menerima `x-cron-secret` (fail-closed)
// dan tidak pernah membaca cookie sesi.
export const POST = withErrorMapping(async (req: NextRequest) => {
  requireCronSecret(req);
  const result = await resolveSyncPegawaiUseCase().execute({
    mode: "incremental",
    dryRun: false,
  });
  const { conflicts, ...summary } = unwrap(result);
  return ok({ ...summary, conflictCount: conflicts.length });
});

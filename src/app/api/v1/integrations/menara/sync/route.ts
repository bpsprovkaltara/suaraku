import type { NextRequest } from "next/server";

import { getMenaraSyncStatus, resolveSyncPegawaiUseCase } from "@/application/composition/menara";
import {
  ok,
  parseBody,
  requireRoles,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import { menaraSyncRequestSchema } from "@/shared/validations/menara-sync.validation";

// `_req` tak dipakai badan handler, tapi wajib dideklarasikan: `withErrorMapping`
// menginfer arity dari handler (handler tanpa parameter menghasilkan route yang
// tak menerima Request), dan `contextFrom(args)` memakai argumen pertama untuk
// melampirkan method/path pada log error tak terduga.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const GET = withErrorMapping(async (_req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  return ok(await getMenaraSyncStatus());
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const body = await parseBody(req, menaraSyncRequestSchema);
  const result = await resolveSyncPegawaiUseCase().execute({
    mode: body.mode,
    dryRun: "dryRun" in body,
  });
  return ok(unwrap(result));
});

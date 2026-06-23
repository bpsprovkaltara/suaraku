import type { NextRequest } from "next/server";

import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveListBidangHandlersUseCase } from "@/application/composition/tickets";

type Ctx = { params: Promise<{ kode: string }> };

// GET = candidate assignees (admins + bidang pegawai) for the delegation picker.
export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN");
  const { kode } = await params;
  return ok(unwrap(await resolveListBidangHandlersUseCase().execute(user, kode)));
});

import type { NextRequest } from "next/server";

import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveRetryWaNotificationUseCase } from "@/application/composition/notifications";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/v1/wa-notifications/[id]/retry — kirim ulang FAILED/EXPIRED (SUPERADMIN)
export const POST = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  return ok(unwrap(await resolveRetryWaNotificationUseCase().execute(id)));
});

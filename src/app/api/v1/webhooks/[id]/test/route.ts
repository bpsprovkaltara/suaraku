import type { NextRequest } from "next/server";

import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveTestWebhookUseCase } from "@/application/composition/webhooks";

type Ctx = { params: Promise<{ id: string }> };

export const POST = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  return ok(unwrap(await resolveTestWebhookUseCase().execute(id)));
});

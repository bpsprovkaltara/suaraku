import type { NextRequest } from "next/server";

import { ok, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveMarkNotificationReadUseCase } from "@/application/composition/notifications";

type Ctx = { params: Promise<{ id: string }> };

export const POST = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { id } = await params;
  return ok(unwrap(await resolveMarkNotificationReadUseCase().execute(user.id, id)).toJSON());
});

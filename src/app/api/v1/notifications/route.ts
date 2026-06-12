import type { NextRequest } from "next/server";

import { ok, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveListNotificationsUseCase } from "@/application/composition/notifications";

export const GET = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const unreadOnly = req.nextUrl.searchParams.get("unread") === "true";
  const result = await resolveListNotificationsUseCase().execute(user.id, { unreadOnly });
  return ok(unwrap(result).map((n) => n.toJSON()));
});

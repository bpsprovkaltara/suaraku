import { ok, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveMarkAllNotificationsReadUseCase } from "@/application/composition/notifications";

export const POST = withErrorMapping(async () => {
  const user = await requireSession();
  return ok(unwrap(await resolveMarkAllNotificationsReadUseCase().execute(user.id)));
});

import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveBulkResetPasswordsUseCase } from "@/application/composition/users";

export const POST = withErrorMapping(async () => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  return ok(unwrap(await resolveBulkResetPasswordsUseCase().execute(user.id)));
});

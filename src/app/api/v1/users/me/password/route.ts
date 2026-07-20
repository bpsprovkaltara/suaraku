import type { NextRequest } from "next/server";

import { noContent, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveChangePasswordUseCase } from "@/application/composition/users";
import { changePasswordSchema } from "@/shared/validations/user.validation";

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession({ allowForcedPasswordChange: true });
  const body = await parseBody(req, changePasswordSchema);
  unwrap(await resolveChangePasswordUseCase().execute(user.id, body));
  return noContent();
});

import type { NextRequest } from "next/server";

import { noContent, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveDeactivateUserUseCase,
  resolveGetUserUseCase,
  resolveUpdateUserUseCase,
} from "@/application/composition/users";
import { updateUserSchema } from "@/shared/validations/user.validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  const result = await resolveGetUserUseCase().execute(id);
  return ok(unwrap(result).toJSON());
});

export const PATCH = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  const data = await parseBody(req, updateUserSchema);
  const result = await resolveUpdateUserUseCase().execute(id, data, user.id);
  return ok(unwrap(result).toJSON());
});

export const DELETE = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  unwrap(await resolveDeactivateUserUseCase().execute(id, user.id));
  return noContent();
});

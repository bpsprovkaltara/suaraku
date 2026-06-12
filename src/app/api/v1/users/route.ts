import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveCreateUserUseCase, resolveListUsersUseCase } from "@/application/composition/users";
import { createUserSchema } from "@/shared/validations/user.validation";
import type { Role } from "@/core/entities/enums";

export const GET = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const sp = req.nextUrl.searchParams;
  const aktif = sp.get("aktif");
  const result = await resolveListUsersUseCase().execute({
    role: (sp.get("role") as Role | null) ?? undefined,
    bidangId: sp.get("bidangId") ?? undefined,
    aktif: aktif === null ? undefined : aktif === "true",
    search: sp.get("search") ?? undefined,
  });
  return ok(unwrap(result).map((u) => u.toJSON()));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const data = await parseBody(req, createUserSchema);
  const result = await resolveCreateUserUseCase().execute(data);
  return created(unwrap(result).toJSON());
});

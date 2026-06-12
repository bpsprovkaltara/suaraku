import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveCreateBidangUseCase, resolveListBidangUseCase } from "@/application/composition/bidang";
import { createBidangSchema } from "@/shared/validations/bidang.validation";

export const GET = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN", "PIMPINAN");
  const search = req.nextUrl.searchParams.get("search") ?? undefined;
  const result = await resolveListBidangUseCase().execute({ search });
  return ok(unwrap(result).map((b) => b.toJSON()));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const data = await parseBody(req, createBidangSchema);
  const result = await resolveCreateBidangUseCase().execute(data);
  return created(unwrap(result).toJSON());
});

import type { NextRequest } from "next/server";

import { noContent, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveDeleteBidangUseCase,
  resolveGetBidangUseCase,
  resolveUpdateBidangUseCase,
} from "@/application/composition/bidang";
import { updateBidangSchema } from "@/shared/validations/bidang.validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN", "PIMPINAN");
  const { id } = await params;
  const result = await resolveGetBidangUseCase().execute(id);
  return ok(unwrap(result).toJSON());
});

export const PATCH = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  const data = await parseBody(req, updateBidangSchema);
  const result = await resolveUpdateBidangUseCase().execute(id, data);
  return ok(unwrap(result).toJSON());
});

export const DELETE = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  const result = await resolveDeleteBidangUseCase().execute(id);
  unwrap(result);
  return noContent();
});

import type { NextRequest } from "next/server";

import { noContent, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveDeleteKbArticleUseCase,
  resolveGetKbArticleUseCase,
  resolveUpdateKbArticleUseCase,
} from "@/application/composition/kb";
import { updateKbArticleSchema } from "@/shared/validations/kb.validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  await requireSession();
  const { id } = await params;
  return ok(unwrap(await resolveGetKbArticleUseCase().execute(id)).toJSON());
});

export const PATCH = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN");
  const { id } = await params;
  const data = await parseBody(req, updateKbArticleSchema);
  return ok(unwrap(await resolveUpdateKbArticleUseCase().execute(id, data)).toJSON());
});

export const DELETE = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN");
  const { id } = await params;
  unwrap(await resolveDeleteKbArticleUseCase().execute(id));
  return noContent();
});

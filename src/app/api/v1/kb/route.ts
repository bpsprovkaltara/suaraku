import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveCreateKbArticleUseCase, resolveListKbArticlesUseCase } from "@/application/composition/kb";
import { createKbArticleSchema } from "@/shared/validations/kb.validation";

export const GET = withErrorMapping(async (req: NextRequest) => {
  await requireSession();
  const sp = req.nextUrl.searchParams;
  const populer = sp.get("populer");
  const result = await resolveListKbArticlesUseCase().execute({
    kategoriId: sp.get("kategoriId") ?? undefined,
    populer: populer === null ? undefined : populer === "true",
    search: sp.get("search") ?? undefined,
  });
  return ok(unwrap(result).map((a) => a.toJSON()));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN");
  const data = await parseBody(req, createKbArticleSchema);
  const result = await resolveCreateKbArticleUseCase().execute(data);
  return created(unwrap(result).toJSON());
});

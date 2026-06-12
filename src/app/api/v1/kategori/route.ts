import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveCreateKategoriUseCase, resolveListKategoriUseCase } from "@/application/composition/kategori";
import { createKategoriSchema } from "@/shared/validations/kategori.validation";

export const GET = withErrorMapping(async (req: NextRequest) => {
  await requireSession();
  const sp = req.nextUrl.searchParams;
  const aktif = sp.get("aktif");
  const result = await resolveListKategoriUseCase().execute({
    bidangId: sp.get("bidangId") ?? undefined,
    aktif: aktif === null ? undefined : aktif === "true",
    search: sp.get("search") ?? undefined,
  });
  return ok(unwrap(result).map((k) => k.toJSON()));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const data = await parseBody(req, createKategoriSchema);
  const result = await resolveCreateKategoriUseCase().execute(data);
  return created(unwrap(result).toJSON());
});

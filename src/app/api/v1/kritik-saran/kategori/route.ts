import type { NextRequest } from "next/server";

import {
  created,
  ok,
  parseBody,
  requireRoles,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import {
  resolveCreateFeedbackKategoriUseCase,
  resolveListFeedbackKategoriUseCase,
} from "@/application/composition/feedback-kategori";
import { createFeedbackKategoriSchema } from "@/shared/validations/feedback-kategori.validation";

export const GET = withErrorMapping(async (req: NextRequest) => {
  await requireSession();
  const sp = req.nextUrl.searchParams;
  const aktif = sp.get("aktif");
  const result = await resolveListFeedbackKategoriUseCase().execute({
    aktif: aktif === null ? undefined : aktif === "true",
    search: sp.get("search") ?? undefined,
  });
  return ok(unwrap(result).map((k) => k.toJSON()));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const data = await parseBody(req, createFeedbackKategoriSchema);
  const result = await resolveCreateFeedbackKategoriUseCase().execute(data);
  return created(unwrap(result).toJSON());
});

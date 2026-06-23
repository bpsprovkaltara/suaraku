import type { NextRequest } from "next/server";

import {
  noContent,
  ok,
  parseBody,
  requireRoles,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import {
  resolveDeleteFeedbackKategoriUseCase,
  resolveGetFeedbackKategoriUseCase,
  resolveUpdateFeedbackKategoriUseCase,
} from "@/application/composition/feedback-kategori";
import { updateFeedbackKategoriSchema } from "@/shared/validations/feedback-kategori.validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  await requireSession();
  const { id } = await params;
  const result = await resolveGetFeedbackKategoriUseCase().execute(id);
  return ok(unwrap(result).toJSON());
});

export const PATCH = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  const data = await parseBody(req, updateFeedbackKategoriSchema);
  const result = await resolveUpdateFeedbackKategoriUseCase().execute(id, data);
  return ok(unwrap(result).toJSON());
});

export const DELETE = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  unwrap(await resolveDeleteFeedbackKategoriUseCase().execute(id));
  return noContent();
});

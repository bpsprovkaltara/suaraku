import type { NextRequest } from "next/server";

import { noContent, ok, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveDeleteAspirasiUseCase,
  resolveGetAspirasiDetailUseCase,
  resolveUpdateAspirasiUseCase,
} from "@/application/composition/aspirasi";
import { updateAspirasiSchema } from "@/shared/validations/aspirasi.validation";

type Ctx = { params: Promise<{ kode: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  await requireSession();
  const { kode } = await params;
  return ok(unwrap(await resolveGetAspirasiDetailUseCase().execute(kode)));
});

// PUT = edit aspirasi content (author only, within the 24h window).
export const PUT = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  const data = await parseBody(req, updateAspirasiSchema);
  unwrap(await resolveUpdateAspirasiUseCase().execute(user, kode, { ...data, lokasi: data.lokasi ?? null }));
  return ok(unwrap(await resolveGetAspirasiDetailUseCase().execute(kode)));
});

// DELETE = remove aspirasi (author only, within the 24h window).
export const DELETE = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  unwrap(await resolveDeleteAspirasiUseCase().execute(user, kode));
  return noContent();
});

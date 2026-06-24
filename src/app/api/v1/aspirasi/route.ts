import type { NextRequest } from "next/server";

import { created, ok, parseBody, parseQuery, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveCreateAspirasiUseCase,
  resolveListAspirasiUseCase,
} from "@/application/composition/aspirasi";
import {
  createAspirasiSchema,
  listAspirasiQuerySchema,
} from "@/shared/validations/aspirasi.validation";

// GET /api/v1/aspirasi?q=&page=&pageSize=  → public board, support-ranked
export const GET = withErrorMapping(async (req: NextRequest) => {
  await requireSession();
  const filter = parseQuery(req.nextUrl.searchParams, listAspirasiQuerySchema);
  return ok(unwrap(await resolveListAspirasiUseCase().execute(filter)));
});

// POST /api/v1/aspirasi  → create an aspirasi (any signed-in user)
export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const data = await parseBody(req, createAspirasiSchema);
  const aspirasi = unwrap(
    await resolveCreateAspirasiUseCase().execute({ ...data, pelaporId: user.id }),
  );
  return created(aspirasi.toJSON());
});

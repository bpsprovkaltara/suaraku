import type { NextRequest } from "next/server";

import { ok, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveMarkCommentSolutionUseCase } from "@/application/composition/forum";
import { markSolutionSchema } from "@/shared/validations/forum.validation";

type Ctx = { params: Promise<{ id: string }> };

// POST = flag/unflag a comment as the accepted solution (handler or owner only).
export const POST = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { id } = await params;
  const { solusi } = await parseBody(req, markSolutionSchema);
  return ok(unwrap(await resolveMarkCommentSolutionUseCase().execute(user, id, solusi)));
});

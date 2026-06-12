import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveAddForumCommentUseCase,
  resolveListForumCommentsUseCase,
} from "@/application/composition/forum";
import { addForumCommentSchema } from "@/shared/validations/forum.validation";

type Ctx = { params: Promise<{ kode: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  return ok(unwrap(await resolveListForumCommentsUseCase().execute(kode, user.id)));
});

export const POST = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  const { teks } = await parseBody(req, addForumCommentSchema);
  return created(unwrap(await resolveAddForumCommentUseCase().execute(user, kode, teks)).toJSON());
});

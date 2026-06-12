import type { NextRequest } from "next/server";

import { ok, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveToggleForumVoteUseCase } from "@/application/composition/forum";

type Ctx = { params: Promise<{ id: string }> };

// POST = toggle the actor's vote on a comment.
export const POST = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { id } = await params;
  return ok(unwrap(await resolveToggleForumVoteUseCase().onComment(user, id)));
});

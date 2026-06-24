import type { NextRequest } from "next/server";

import { ok, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveToggleForumVoteUseCase } from "@/application/composition/forum";

type Ctx = { params: Promise<{ kode: string }> };

// POST = toggle the actor's vote on the aspirasi thread.
export const POST = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  return ok(unwrap(await resolveToggleForumVoteUseCase().onThread(user, kode)));
});

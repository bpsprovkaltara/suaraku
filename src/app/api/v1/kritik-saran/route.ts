import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveListAnonFeedbackUseCase,
  resolveSubmitAnonFeedbackUseCase,
} from "@/application/composition/anon-feedback";
import { createAnonFeedbackSchema } from "@/shared/validations/anon-feedback.validation";

// List is review-only for SUPERADMIN.
export const GET = withErrorMapping(async () => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  return ok(unwrap(await resolveListAnonFeedbackUseCase().execute()).map((f) => f.toPublicView()));
});

// Submission gates on a session (employees only) but persists NOTHING about the
// submitter — the identity is never linked to the feedback row.
export const POST = withErrorMapping(async (req: NextRequest) => {
  await requireSession();
  const data = await parseBody(req, createAnonFeedbackSchema);
  unwrap(await resolveSubmitAnonFeedbackUseCase().execute(data));
  return created({ ok: true });
});

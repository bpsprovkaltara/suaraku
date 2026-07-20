import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveListAnonFeedbackUseCase,
  resolveSubmitAnonFeedbackUseCase,
} from "@/application/composition/anon-feedback";
import { notifyAfterAnonFeedbackSubmitted } from "@/application/anon-feedback/notify-after-submit";
import { createAnonFeedbackSchema } from "@/shared/validations/anon-feedback.validation";

// List is review-only for SUPERADMIN.
export const GET = withErrorMapping(async () => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  return ok(unwrap(await resolveListAnonFeedbackUseCase().execute()));
});

// Submission gates on a session (employees only) but persists NOTHING about the
// submitter — the identity is never linked to the feedback row.
export const POST = withErrorMapping(async (req: NextRequest) => {
  await requireSession();
  const data = await parseBody(req, createAnonFeedbackSchema);
  const feedback = unwrap(await resolveSubmitAnonFeedbackUseCase().execute(data));
  const view = feedback.toPublicView();
  await notifyAfterAnonFeedbackSubmitted({
    kategoriBebas: view.kategoriBebas,
    createdAt: view.createdAt,
  });
  return created({ ok: true });
});

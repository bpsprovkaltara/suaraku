import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveCreateWebhookUseCase, resolveListWebhooksUseCase } from "@/application/composition/webhooks";
import { createWebhookSchema } from "@/shared/validations/webhook.validation";

export const GET = withErrorMapping(async () => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  return ok(unwrap(await resolveListWebhooksUseCase().execute()).map((w) => w.toJSON()));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const data = await parseBody(req, createWebhookSchema);
  return created(unwrap(await resolveCreateWebhookUseCase().execute(data)).toJSON());
});

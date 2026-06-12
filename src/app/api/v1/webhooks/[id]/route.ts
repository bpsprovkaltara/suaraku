import type { NextRequest } from "next/server";

import { noContent, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveDeleteWebhookUseCase,
  resolveGetWebhookUseCase,
  resolveUpdateWebhookUseCase,
} from "@/application/composition/webhooks";
import { updateWebhookSchema } from "@/shared/validations/webhook.validation";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  return ok(unwrap(await resolveGetWebhookUseCase().execute(id)).toJSON());
});

export const PATCH = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  const data = await parseBody(req, updateWebhookSchema);
  return ok(unwrap(await resolveUpdateWebhookUseCase().execute(id, data)).toJSON());
});

export const DELETE = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const { id } = await params;
  unwrap(await resolveDeleteWebhookUseCase().execute(id));
  return noContent();
});

import type { NextRequest } from "next/server";

import { ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveChangeTicketStatusUseCase,
  resolveGetTicketDetailUseCase,
} from "@/application/composition/tickets";
import { changeStatusSchema } from "@/shared/validations/ticket.validation";

type Ctx = { params: Promise<{ kode: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  // Authz (ownership/role) lives in the use case via Actor — see ticket-authorization.
  return ok(unwrap(await resolveGetTicketDetailUseCase().execute(user, kode)));
});

// PATCH = admin status transition.
export const PATCH = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN");
  const { kode } = await params;
  const { status } = await parseBody(req, changeStatusSchema);
  unwrap(await resolveChangeTicketStatusUseCase().execute(user, kode, status));
  const detail = await resolveGetTicketDetailUseCase().execute(user, kode);
  return ok(unwrap(detail));
});

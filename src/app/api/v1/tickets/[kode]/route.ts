import type { NextRequest } from "next/server";

import { AuthorizationError } from "@/application/errors";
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
  const result = await resolveGetTicketDetailUseCase().execute(kode);
  const ticket = unwrap(result);
  const canView =
    ticket.pelaporId === user.id ||
    user.role === "SUPERADMIN" ||
    user.role === "PIMPINAN" ||
    (user.role === "ADMIN" && ticket.bidangId === user.bidangId);

  if (!canView) {
    throw new AuthorizationError("Anda tidak memiliki akses untuk melihat tiket ini.");
  }

  return ok(ticket);
});

// PATCH = admin status transition.
export const PATCH = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN");
  const { kode } = await params;
  const { status } = await parseBody(req, changeStatusSchema);
  unwrap(await resolveChangeTicketStatusUseCase().execute(user, kode, status));
  const detail = await resolveGetTicketDetailUseCase().execute(kode);
  return ok(unwrap(detail));
});

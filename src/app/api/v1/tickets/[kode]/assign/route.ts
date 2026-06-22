import type { NextRequest } from "next/server";

import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveAssignTicketUseCase,
  resolveGetTicketDetailUseCase,
} from "@/application/composition/tickets";

type Ctx = { params: Promise<{ kode: string }> };

// POST = assign the ticket to the acting handler.
export const POST = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN");
  const { kode } = await params;
  unwrap(await resolveAssignTicketUseCase().execute(user, kode));
  return ok(unwrap(await resolveGetTicketDetailUseCase().execute(user, kode)));
});

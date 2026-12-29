import type { NextRequest } from "next/server";

import { ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveAssignTicketUseCase,
  resolveGetTicketDetailUseCase,
} from "@/application/composition/tickets";
import { kabarkanTiket } from "@/application/notifications/kabarkan";
import { assignTicketSchema } from "@/shared/validations/ticket.validation";

type Ctx = { params: Promise<{ kode: string }> };

// POST = delegate the ticket to a specific handler (admin/superadmin only).
export const POST = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN");
  const { kode } = await params;
  const { assigneeId } = await parseBody(req, assignTicketSchema);
  unwrap(await resolveAssignTicketUseCase().execute(user, kode, assigneeId));
  const detail = unwrap(await resolveGetTicketDetailUseCase().execute(user, kode));

  // Best-effort: kabari pelapor (aplikasi + push) dan penanggung jawab baru
  // (aplikasi + push + WA).
  await kabarkanTiket("penugasan", { ticketId: detail.id }, (k) => k.ditugaskan(detail.id, assigneeId));

  return ok(detail);
});

import type { NextRequest } from "next/server";

import { ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveAssignTicketUseCase,
  resolveGetTicketDetailUseCase,
} from "@/application/composition/tickets";
import { resolveNotifyTicketReporterUseCase } from "@/application/composition/notifications";
import { logError } from "@/infrastructure/logging/logger";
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

  // Best-effort: beri tahu pelapor bahwa tiketnya telah ditugaskan.
  try {
    await resolveNotifyTicketReporterUseCase().execute({
      ticketId: detail.id,
      event: "ASSIGNED",
      judul: detail.judul,
      assigneeName: detail.assignee?.nama,
      assigneeId,
    });
  } catch (e) {
    logError("Gagal kirim notifikasi WA penugasan ke pelapor", { kode }, e);
  }

  return ok(detail);
});

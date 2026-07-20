import type { NextRequest } from "next/server";

import { noContent, ok, parseBody, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveChangeTicketStatusUseCase,
  resolveDeleteTicketUseCase,
  resolveGetTicketDetailUseCase,
  resolveUpdateTicketUseCase,
} from "@/application/composition/tickets";
import {
  resolveNotifyTicketReporterUseCase,
  resolveNotifyTicketReporterInternalUseCase,
} from "@/application/composition/notifications";
import { notifyAfterTicketStatusChanged } from "@/application/tickets/notify-after-status-change";
import { logError } from "@/infrastructure/logging/logger";
import { changeStatusSchema, updateTicketSchema } from "@/shared/validations/ticket.validation";

type Ctx = { params: Promise<{ kode: string }> };

export const GET = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  // Authz (ownership/role) lives in the use case via Actor — see ticket-authorization.
  return ok(unwrap(await resolveGetTicketDetailUseCase().execute(user, kode)));
});

// PATCH = handler status transition (admin/superadmin or bidang pegawai).
export const PATCH = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  requireRoles(user, "ADMIN", "SUPERADMIN", "PEGAWAI");
  const { kode } = await params;
  const { status } = await parseBody(req, changeStatusSchema);
  unwrap(await resolveChangeTicketStatusUseCase().execute(user, kode, status));
  const detail = unwrap(await resolveGetTicketDetailUseCase().execute(user, kode));

  // Best-effort: beri tahu pelapor saat tiket mulai diproses / diselesaikan.
  if (status === "DIPROSES" || status === "SELESAI") {
    try {
      await resolveNotifyTicketReporterUseCase().execute({
        ticketId: detail.id,
        event: status,
        judul: detail.judul,
      });
    } catch (e) {
      logError("Gagal kirim notifikasi WA status ke pelapor", { kode, status }, e);
    }

    try {
      await resolveNotifyTicketReporterInternalUseCase().execute({
        ticketId: detail.id,
        event: status,
        judul: detail.judul,
      });
    } catch (e) {
      logError("Gagal buat notifikasi in-app status ke pelapor", { kode, status }, e);
    }
  }

  await notifyAfterTicketStatusChanged({
    ticketId: detail.id,
    kode: detail.kode,
    judul: detail.judul,
    status,
  });

  return ok(detail);
});

// PUT = edit ticket content (reporter only, unassigned, within 24h window).
export const PUT = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  const data = await parseBody(req, updateTicketSchema);
  unwrap(await resolveUpdateTicketUseCase().execute(user, kode, { ...data, lokasi: data.lokasi ?? null }));
  return ok(unwrap(await resolveGetTicketDetailUseCase().execute(user, kode)));
});

// DELETE = remove ticket (reporter only, unassigned, within 24h window).
export const DELETE = withErrorMapping(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  unwrap(await resolveDeleteTicketUseCase().execute(user, kode));
  return noContent();
});

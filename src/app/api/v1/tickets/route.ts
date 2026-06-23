import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { AuthorizationError } from "@/application/errors";
import {
  resolveCreateTicketUseCase,
  resolveListInboxUseCase,
  resolveListMyTicketsUseCase,
  resolveListPublicTicketsUseCase,
} from "@/application/composition/tickets";
import { resolveNotifyNewTicketAdminsUseCase } from "@/application/composition/notifications";
import { logError } from "@/infrastructure/logging/logger";
import { createTicketSchema } from "@/shared/validations/ticket.validation";
import type { TicketInboxFilter } from "@/core/repositories/ITicketRepository";
import { TicketStatus, type TicketStatus as TicketStatusType } from "@/core/entities/enums";
import { canAccessInbox, inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";

const VALID_STATUSES = new Set<string>(Object.values(TicketStatus));

function parseStatus(value: string | null): TicketStatusType | undefined {
  if (!value || !VALID_STATUSES.has(value)) return undefined;
  return value as TicketStatusType;
}

function parseStatusIn(value: string | null): TicketStatusType[] | undefined {
  if (!value) return undefined;
  const items = value
    .split(",")
    .map((s) => s.trim())
    .filter((s) => VALID_STATUSES.has(s)) as TicketStatusType[];
  return items.length > 0 ? items : undefined;
}

function parsePage(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function parsePageSize(value: string | null): number | undefined {
  if (!value) return undefined;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 100) : undefined;
}

// GET /api/v1/tickets?scope=mine        → reporter's own tickets
// GET /api/v1/tickets?scope=inbox       → handler inbox (role-scoped to bidang)
// GET /api/v1/tickets?scope=public      → open board of PUBLIK tickets (any signed-in user)
export const GET = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const sp = req.nextUrl.searchParams;
  const scope = sp.get("scope") ?? "mine";

  if (scope === "public") {
    const filter: TicketInboxFilter = {
      status: parseStatus(sp.get("status")),
      statusIn: parseStatusIn(sp.get("statusIn")),
      statusNot: parseStatus(sp.get("statusNot")),
      kategoriSlug: sp.get("kategori") ?? undefined,
      page: parsePage(sp.get("page")),
      pageSize: parsePageSize(sp.get("pageSize")),
    };
    const result = await resolveListPublicTicketsUseCase().execute(filter);
    return ok(unwrap(result));
  }

  if (scope === "inbox") {
    // Handler inbox: SUPERADMIN/PIMPINAN (semua bidang) atau ADMIN/PEGAWAI yang
    // di-scope ke sebuah bidang. Pegawai tanpa bidang ditolak agar tidak bocor.
    if (!canAccessInbox(user)) throw new AuthorizationError("Anda tidak memiliki akses kotak masuk.");
    const filter: TicketInboxFilter = {
      status: parseStatus(sp.get("status")),
      statusIn: parseStatusIn(sp.get("statusIn")),
      statusNot: parseStatus(sp.get("statusNot")),
      assignee: sp.get("assignee") === "none" ? "none" : undefined,
      kategoriSlug: sp.get("kategori") ?? undefined,
      page: parsePage(sp.get("page")),
      pageSize: parsePageSize(sp.get("pageSize")),
    };
    const result = await resolveListInboxUseCase().execute(inboxScopeFor(user), filter);
    return ok(unwrap(result));
  }

  const result = await resolveListMyTicketsUseCase().execute(user.id);
  return ok(unwrap(result));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const data = await parseBody(req, createTicketSchema);
  const result = await resolveCreateTicketUseCase().execute({ ...data, pelaporId: user.id });
  const ticket = unwrap(result).toJSON();

  // Best-effort: notifikasi WA ke admin bidang. Tidak boleh menggagalkan tiket.
  try {
    const notif = await resolveNotifyNewTicketAdminsUseCase().execute({
      ticketId: ticket.id,
      judul: ticket.judul,
      prioritas: ticket.prioritas,
    });
    if (notif.ok && notif.value.recipients === 0) {
      logError("Notifikasi WA dilewati: tidak ada admin bernomor", { ticketId: ticket.id });
    }
  } catch (e) {
    logError("Gagal kirim notifikasi WA tiket", { ticketId: ticket.id }, e);
  }

  return created(ticket);
});

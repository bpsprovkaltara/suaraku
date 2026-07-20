import type { NextRequest } from "next/server";

import { created, ok, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveCreateTicketUseCase,
  resolveListInboxUseCase,
  resolveListMyTicketsUseCase,
} from "@/application/composition/tickets";
import { notifyAfterTicketCreated } from "@/application/tickets/notify-after-create";
import { createTicketSchema } from "@/shared/validations/ticket.validation";
import type { TicketInboxFilter } from "@/core/repositories/ITicketRepository";
import { TicketStatus, type TicketStatus as TicketStatusType } from "@/core/entities/enums";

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
export const GET = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const sp = req.nextUrl.searchParams;
  const scope = sp.get("scope") ?? "mine";

  if (scope === "inbox") {
    const filter: TicketInboxFilter = {
      status: parseStatus(sp.get("status")),
      statusIn: parseStatusIn(sp.get("statusIn")),
      statusNot: parseStatus(sp.get("statusNot")),
      assignee: sp.get("assignee") === "none" ? "none" : undefined,
      kategoriSlug: sp.get("kategori") ?? undefined,
      search: sp.get("q")?.trim() || undefined,
      page: parsePage(sp.get("page")),
      pageSize: parsePageSize(sp.get("pageSize")),
    };
    const result = await resolveListInboxUseCase().execute(user, filter);
    return ok(unwrap(result));
  }

  const result = await resolveListMyTicketsUseCase().execute(user.id, {
    search: sp.get("q")?.trim() || undefined,
  });
  return ok(unwrap(result));
});

export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const data = await parseBody(req, createTicketSchema);
  const result = await resolveCreateTicketUseCase().execute({ ...data, pelaporId: user.id });
  const ticket = unwrap(result).toJSON();

  await notifyAfterTicketCreated({
    ticketId: ticket.id,
    judul: ticket.judul,
    prioritas: ticket.prioritas,
  });

  return created(ticket);
});

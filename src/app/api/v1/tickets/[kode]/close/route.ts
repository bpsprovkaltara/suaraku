import type { NextRequest } from "next/server";

import { ok, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveCloseTicketUseCase,
  resolveGetTicketDetailUseCase,
} from "@/application/composition/tickets";
import { kabarkanTiket } from "@/application/notifications/kabarkan";
import { closeTicketSchema } from "@/shared/validations/ticket.validation";

type Ctx = { params: Promise<{ kode: string }> };

// POST = reporter confirms a SELESAI ticket with a 1–5 rating → DITUTUP.
export const POST = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  const { rating, ulasan } = await parseBody(req, closeTicketSchema);
  unwrap(await resolveCloseTicketUseCase().execute(user, kode, rating, ulasan ?? null));
  const detail = unwrap(await resolveGetTicketDetailUseCase().execute(user, kode));

  // Best-effort: kabari penanggung jawab; penilaian 1–2 juga ke admin bidang.
  await kabarkanTiket("tiket ditutup", { ticketId: detail.id }, (k) => k.ditutup(detail.id, rating));

  return ok(detail);
});

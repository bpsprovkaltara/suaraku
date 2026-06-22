import type { NextRequest } from "next/server";

import { ok, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveCloseTicketUseCase,
  resolveGetTicketDetailUseCase,
} from "@/application/composition/tickets";
import { closeTicketSchema } from "@/shared/validations/ticket.validation";

type Ctx = { params: Promise<{ kode: string }> };

// POST = reporter confirms a SELESAI ticket with a 1–5 rating → DITUTUP.
export const POST = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  const { rating, ulasan } = await parseBody(req, closeTicketSchema);
  unwrap(await resolveCloseTicketUseCase().execute(user, kode, rating, ulasan ?? null));
  return ok(unwrap(await resolveGetTicketDetailUseCase().execute(user, kode)));
});

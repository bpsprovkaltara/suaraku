import type { NextRequest } from "next/server";

import { created, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveAddTicketReplyUseCase } from "@/application/composition/tickets";
import { replySchema } from "@/shared/validations/ticket.validation";

type Ctx = { params: Promise<{ kode: string }> };

// POST = append a reply/comment. Owner or handler; blocked once DITUTUP.
// Returns the created event id so the client can attach documents to it.
export const POST = withErrorMapping(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireSession();
  const { kode } = await params;
  const { teks } = await parseBody(req, replySchema);
  const { eventId } = unwrap(await resolveAddTicketReplyUseCase().execute(user, kode, teks));
  return created({ eventId });
});

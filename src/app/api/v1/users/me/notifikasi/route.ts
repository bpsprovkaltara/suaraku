import type { NextRequest } from "next/server";

import { ok, parseBody, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveAmbilPreferensiNotifikasi,
  resolveUbahPreferensiNotifikasi,
} from "@/application/composition/notifikasi";
import { preferensiNotifikasiSchema } from "@/shared/validations/notification.validation";

export const GET = withErrorMapping(async () => {
  const user = await requireSession();
  return ok(unwrap(await resolveAmbilPreferensiNotifikasi().execute(user.id)));
});

// PATCH = pilihan WA. Tugas baru, SLA dan akun tetap dikirim lewat WA.
export const PATCH = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const body = await parseBody(req, preferensiNotifikasiSchema);
  return ok(unwrap(await resolveUbahPreferensiNotifikasi().execute(user.id, body)));
});

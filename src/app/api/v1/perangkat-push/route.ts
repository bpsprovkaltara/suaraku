import type { NextRequest } from "next/server";

import { noContent, ok, parseBody, parseQuery, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveDaftarkanPerangkatPush,
  resolveHapusPerangkatPush,
} from "@/application/composition/notifikasi";
import { hapusPerangkatPushSchema, perangkatPushSchema } from "@/shared/validations/notification.validation";

// POST = daftarkan perangkat ini untuk push milik pengguna yang masuk.
export const POST = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const { fid, platform } = await parseBody(req, perangkatPushSchema);
  const userAgent = req.headers.get("user-agent");
  return ok(unwrap(await resolveDaftarkanPerangkatPush().execute(user.id, { fid, platform, userAgent })));
});

// DELETE ?fid= = berhenti menerima push di perangkat ini (hanya milik sendiri).
export const DELETE = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const { fid } = parseQuery(req.nextUrl.searchParams, hapusPerangkatPushSchema);
  unwrap(await resolveHapusPerangkatPush().execute(user.id, fid));
  return noContent();
});

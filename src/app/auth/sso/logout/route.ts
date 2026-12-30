import type { NextRequest } from "next/server";

import { isDocumentNavigation, logout } from "@/application/auth/sso-flow";

/**
 * Tombol Keluar. GET, karena CSP `form-action 'self'` memblokir pengalihan form POST ke Accounts;
 * prefetch dan situs lain ditolak supaya tidak bisa mengeluarkan pengguna.
 */
export async function GET(req: NextRequest) {
  if (!isDocumentNavigation(req)) return new Response(null, { status: 204 });
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return new Response(null, { status: 302, headers: { location: "/" } });
  }
  return logout(req);
}

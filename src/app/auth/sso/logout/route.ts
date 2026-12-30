import type { NextRequest } from "next/server";

import { isDocumentNavigation, logout } from "@/application/auth/sso-flow";

/**
 * Tombol Keluar. GET, karena CSP `form-action 'self'` memblokir pengalihan form POST ke Accounts;
 * prefetch dan situs lain ditolak supaya tidak bisa mengeluarkan pengguna.
 */
export async function GET(req: NextRequest) {
  if (!isDocumentNavigation(req)) return new Response(null, { status: 204 });
  // Peramban lama tidak mengirim Sec-Fetch-Site; pakai asal halamannya.
  const referer = URL.parse(req.headers.get("referer") ?? "");
  const fromApp = !!referer && referer.origin === URL.parse(process.env.NEXTAUTH_URL ?? "")?.origin;
  const site = req.headers.get("sec-fetch-site") || (fromApp ? "same-origin" : null);
  if (site !== "same-origin" && site !== "none") {
    return new Response(null, { status: 302, headers: { location: "/" } });
  }
  return logout(req);
}

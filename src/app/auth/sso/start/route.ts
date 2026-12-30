import type { NextRequest } from "next/server";

import { isDocumentNavigation, startSso } from "@/application/auth/sso-flow";
import { withAccountsDeadline } from "@/infrastructure/auth/accounts-sso";
import { isAccountsSsoEnabled } from "@/shared/config/accounts-sso";
import { sanitizeInternalPath } from "@/shared/validations/internal-path.validation";

/** Mulai masuk lewat Accounts: `mode=silent` memeriksa sesi tanpa interaksi, selain itu login biasa. */
export async function GET(req: NextRequest) {
  // Router Next.js mengulang sebagai navigasi penuh bila balasannya bukan RSC.
  if (!isDocumentNavigation(req)) return new Response(null, { status: 204 });
  if (!isAccountsSsoEnabled()) return new Response(null, { status: 302, headers: { location: "/login?local=1" } });
  const query = req.nextUrl.searchParams;
  return withAccountsDeadline(() =>
    startSso({
      mode: query.get("mode") === "silent" ? "silent" : "redirect",
      next: sanitizeInternalPath(query.get("next")),
      retried: false,
    }),
  );
}

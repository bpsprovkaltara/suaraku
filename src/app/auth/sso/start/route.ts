import type { NextRequest } from "next/server";

import { isDocumentNavigation, startSso } from "@/application/auth/sso-flow";
import { withAccountsDeadline } from "@/infrastructure/auth/accounts-sso";
import { isAccountsSsoEnabled, sanitizeRequestId } from "@/shared/config/accounts-sso";
import { sanitizeInternalPath } from "@/shared/validations/internal-path.validation";

/** Mulai masuk lewat Accounts: `mode=silent` memeriksa sesi tanpa interaksi, `mode=tab` untuk tab baru, selain itu redirect. */
export async function GET(req: NextRequest) {
  // Router Next.js mengulang sebagai navigasi penuh bila balasannya bukan RSC.
  if (!isDocumentNavigation(req)) return new Response(null, { status: 204 });
  if (!isAccountsSsoEnabled()) return new Response(null, { status: 302, headers: { location: "/login?local=1" } });
  const query = req.nextUrl.searchParams;
  const rawMode = query.get("mode");
  const requestId = rawMode === "tab" ? sanitizeRequestId(query.get("rid")) : null;
  const mode = rawMode === "silent" ? "silent" : requestId ? "tab" : "redirect";
  return withAccountsDeadline(() =>
    startSso({
      mode,
      next: sanitizeInternalPath(query.get("next")),
      requestId,
      retried: false,
    }),
  );
}

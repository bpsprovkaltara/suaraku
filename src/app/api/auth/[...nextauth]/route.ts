import type { NextRequest } from "next/server";

import { finishSso } from "@/application/auth/sso-flow";
import { handlers } from "@/infrastructure/auth/auth";
import { isAccountsSsoEnabled } from "@/shared/config/accounts-sso";

export const { POST } = handlers;

export async function GET(req: NextRequest) {
  return isAccountsSsoEnabled() && req.nextUrl.pathname === "/api/auth/callback/accounts"
    ? finishSso(req, () => handlers.GET(req))
    : handlers.GET(req);
}

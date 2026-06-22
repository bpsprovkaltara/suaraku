import type { NextRequest } from "next/server";

import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import { resolveListWaNotificationsUseCase } from "@/application/composition/notifications";
import { WaStatus, type WaStatus as WaStatusType } from "@/core/entities/enums";

const VALID = new Set<string>(Object.values(WaStatus));

function parseStatus(value: string | null): WaStatusType | undefined {
  return value && VALID.has(value) ? (value as WaStatusType) : undefined;
}

// GET /api/v1/wa-notifications?status=&search=  → dashboard kiriman WA (SUPERADMIN)
export const GET = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  requireRoles(user, "SUPERADMIN");
  const sp = req.nextUrl.searchParams;
  const result = await resolveListWaNotificationsUseCase().execute({
    status: parseStatus(sp.get("status")),
    search: sp.get("search") ?? undefined,
  });
  return ok(unwrap(result));
});

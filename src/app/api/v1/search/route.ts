import type { NextRequest } from "next/server";

import { resolveSearchAggregatorUseCase } from "@/application/composition/search";
import type { Actor } from "@/core/auth/Actor";
import {
  ok,
  parseQuery,
  requireSession,
  unwrap,
  withErrorMapping,
} from "@/interface-adapters/http";
import { searchQuerySchema } from "@/shared/validations/search.validation";

// GET /api/v1/search?q=...&limit=5
// Pencarian global lintas-modul (tiket/aspirasi/kb). Authorization tiket
// di-scope per-Actor lewat SearchAggregator (canAccessInbox vs ListMyTickets).
// INVARIANT: anon-feedback tidak pernah ikut; lihat SearchAggregator.
export const GET = withErrorMapping(async (req: NextRequest) => {
  const user = await requireSession();
  const { q, limit } = parseQuery(req.nextUrl.searchParams, searchQuerySchema);

  const actor: Actor = {
    id: user.id,
    role: user.role,
    roles: user.roles,
    bidangId: user.bidangId,
    name: user.name ?? null,
  };

  const result = await resolveSearchAggregatorUseCase().execute(actor, q, limit);
  return ok(unwrap(result));
});

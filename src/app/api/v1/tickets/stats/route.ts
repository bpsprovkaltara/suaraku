import { ok, requireRoles, requireSession, unwrap, withErrorMapping } from "@/interface-adapters/http";
import {
  resolveCountMyActiveTicketsUseCase,
  resolveCountOpenInboxUseCase,
  resolveGetInboxStatsUseCase,
} from "@/application/composition/tickets";
import { inboxScopeFor } from "@/core/services/tickets/ticket-authorization";
import type { InboxStats } from "@/core/repositories/ITicketRepository";

const EMPTY_STATS: InboxStats = {
  baru: 0,
  diproses: 0,
  tertunda: 0,
  belumDitugaskan: 0,
  selesai: 0,
  ditutup: 0,
};

// GET /api/v1/tickets/stats → inbox counters plus role-aware sidebar badges.
export const GET = withErrorMapping(async () => {
  const user = await requireSession();

  if (user.role === "PEGAWAI") {
    const myActive = unwrap(await resolveCountMyActiveTicketsUseCase().execute(user.id));
    // Pegawai bidang juga handler → sertakan badge kotak masuk untuk bidangnya.
    const inboxOpen = user.bidangId
      ? unwrap(await resolveCountOpenInboxUseCase().execute(user.bidangId))
      : null;
    return ok({
      ...EMPTY_STATS,
      badges: { myActive, inboxOpen },
    });
  }

  requireRoles(user, "ADMIN", "SUPERADMIN", "PIMPINAN");
  const scope = inboxScopeFor(user);
  const [stats, inboxOpen] = await Promise.all([
    resolveGetInboxStatsUseCase().execute(scope),
    resolveCountOpenInboxUseCase().execute(scope),
  ]);

  return ok({
    ...unwrap(stats),
    badges: { myActive: null, inboxOpen: unwrap(inboxOpen) },
  });
});

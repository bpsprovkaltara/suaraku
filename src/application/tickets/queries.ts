import "server-only";

import {
  resolveCountMyActiveTicketsUseCase,
  resolveCountOpenInboxUseCase,
  resolveGetInboxStatsUseCase,
  resolveGetServiceAnalyticsUseCase,
  resolveGetTicketDetailUseCase,
  resolveListInboxUseCase,
  resolveListMyTicketsUseCase,
} from "@/application/composition/tickets";
import {
  resolveListKategoriFilterOptionsUseCase,
  resolveListKategoriOptionsUseCase,
} from "@/application/composition/kategori";
import type { DomainError } from "@/core/errors";
import type {
  AnalyticsOverview,
  InboxStats,
  TicketDetailDTO,
  TicketInboxFilter,
  TicketRowDTO,
} from "@/core/repositories/ITicketRepository";
import type {
  KategoriFilterOptionDTO,
  KategoriOptionDTO,
} from "@/core/repositories/IKategoriRepository";
import type { Result } from "@/shared-kernel/result";

// Re-export the core read models under the names server components already use.
export type TicketRow = TicketRowDTO;
export type { AnalyticsOverview, TicketDetailDTO };
export type KategoriOption = KategoriOptionDTO;

// Server components consume use cases directly (not over HTTP). Read use cases
// only ever return ok(); throw defensively so a failure surfaces, not silently.
function take<T>(result: Result<T, DomainError>): T {
  if (!result.ok) throw result.error;
  return result.value;
}

export async function listMyTickets(userId: string): Promise<TicketRow[]> {
  return take(await resolveListMyTicketsUseCase().execute(userId));
}

export async function listInbox(
  bidangId: string | null,
  filter?: TicketInboxFilter,
): Promise<TicketRow[]> {
  return take(await resolveListInboxUseCase().execute(bidangId, filter));
}

export async function countMyActive(userId: string): Promise<number> {
  return take(await resolveCountMyActiveTicketsUseCase().execute(userId));
}

export async function countInboxOpen(bidangId: string | null): Promise<number> {
  return take(await resolveCountOpenInboxUseCase().execute(bidangId));
}

export async function inboxStats(bidangId: string | null): Promise<InboxStats> {
  return take(await resolveGetInboxStatsUseCase().execute(bidangId));
}

export async function listKategoriOptions(
  bidangId: string | null,
): Promise<KategoriFilterOptionDTO[]> {
  return take(await resolveListKategoriFilterOptionsUseCase().execute(bidangId));
}

export async function listAllKategori(): Promise<KategoriOption[]> {
  return take(await resolveListKategoriOptionsUseCase().execute());
}

export async function getTicketByKode(kode: string): Promise<TicketDetailDTO | null> {
  const result = await resolveGetTicketDetailUseCase().execute(kode);
  return result.ok ? result.value : null;
}

export async function serviceAnalytics(bidangId: string | null): Promise<AnalyticsOverview> {
  return take(await resolveGetServiceAnalyticsUseCase().execute(bidangId));
}

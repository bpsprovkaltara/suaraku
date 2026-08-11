import { ListAspirasi } from "@/core/use-cases/aspirasi/ListAspirasi";
import { ListInbox } from "@/core/use-cases/tickets/ListInbox";
import { ListKbArticles } from "@/core/use-cases/kb/ListKbArticles";
import { ListMyTickets } from "@/core/use-cases/tickets/ListMyTickets";
import { SearchAggregator } from "@/core/use-cases/search/SearchAggregator";
import {
  resolveListAspirasiUseCase,
} from "@/application/composition/aspirasi";
import {
  resolveListInboxUseCase,
  resolveListMyTicketsUseCase,
} from "@/application/composition/tickets";
import { resolveListKbArticlesUseCase } from "@/application/composition/kb";

// Composition root untuk search aggregator. Reuse use-case list yang sudah
// ada supaya authorization, pagination, dan filter konsisten dengan route
// /api/v1/{tickets,aspirasi,kb}.
//
// Catatan: instance use-case dibangun ulang per request agar tidak menyimpan
// state (sama dengan pola composition root modul lain).
export const resolveSearchAggregatorUseCase = (): SearchAggregator => {
  const listMyTickets: ListMyTickets = resolveListMyTicketsUseCase();
  const listInbox: ListInbox = resolveListInboxUseCase();
  const listAspirasi: ListAspirasi = resolveListAspirasiUseCase();
  const listKbArticles: ListKbArticles = resolveListKbArticlesUseCase();
  return new SearchAggregator(listMyTickets, listInbox, listAspirasi, listKbArticles);
};

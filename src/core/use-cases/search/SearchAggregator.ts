import type { Actor } from "@/core/auth/Actor";
import type { DomainError } from "@/core/errors";
import type { AspirasiRowDTO } from "@/core/repositories/IAspirasiRepository";
import type { KbArticle } from "@/core/entities/KbArticle";
import type { TicketRowDTO } from "@/core/repositories/ITicketRepository";
import { canAccessInbox } from "@/core/use-cases/tickets/ticket-authorization";
import { ok, type Result } from "@/shared-kernel/result";

import type { ListAspirasi } from "@/core/use-cases/aspirasi/ListAspirasi";
import type { ListInbox } from "@/core/use-cases/tickets/ListInbox";
import type { ListKbArticles } from "@/core/use-cases/kb/ListKbArticles";
import type { ListMyTickets } from "@/core/use-cases/tickets/ListMyTickets";
import type { SearchHit, SearchResultsDTO } from "./types";

// SearchAggregator — orkestrator pencarian global topbar. Memanfaatkan use-case
// list yang sudah ada (tidak meng-query Prisma langsung) supaya authorization
// row-level untuk tiket tetap lewat Actor + ticket-authorization policy.
//
// Setiap modul di-fan-out via Promise.allSettled sehingga kegagalan satu modul
// (mis. timeout/error transien) tidak menggagalkan modul lain — modul yang gagal
// dianggap hasil kosong.
//
// INVARIANT zero-knowledge: aggregator ini TIDAK boleh memanggil repo/use-case
// anon-feedback. Lihat tests/search-aggregator.test.ts untuk regression test.
export class SearchAggregator {
  constructor(
    private readonly listMyTickets: ListMyTickets,
    private readonly listInbox: ListInbox,
    private readonly listAspirasi: ListAspirasi,
    private readonly listKbArticles: ListKbArticles,
  ) {}

  async execute(
    actor: Actor,
    q: string,
    limit = 5,
  ): Promise<Result<SearchResultsDTO, DomainError>> {
    const trimmed = q.trim();
    if (trimmed.length === 0) {
      return ok({ tiket: [], aspirasi: [], kb: [] });
    }
    const safeLimit = Math.max(1, Math.min(limit, 20));

    // Tiket di-scope per-Actor: handler (canAccessInbox) lihat inbox bidangnya
    // (atau semua utk SUPERADMIN/PIMPINAN); selainnya lihat tiket sendiri.
    const ticketTask = canAccessInbox(actor)
      ? this.listInbox
          .execute(actor, { search: trimmed, pageSize: safeLimit })
          .then((r) => (r.ok ? r.value.items : []))
      : this.listMyTickets
          .execute(actor.id, { search: trimmed })
          .then((r) => (r.ok ? r.value : []));

    const aspirasiTask = this.listAspirasi
      .execute({ q: trimmed, pageSize: safeLimit })
      .then((r) => (r.ok ? r.value.items : []));

    const kbTask = this.listKbArticles
      .execute({ search: trimmed })
      .then(async (r) => {
        if (!r.ok) return [];
        // KB tidak paginate di use-case-nya; ambil sejumlah safeLimit.
        return r.value.slice(0, safeLimit);
      });

    const settled = await Promise.allSettled([ticketTask, aspirasiTask, kbTask]);

    const tiket = settled[0].status === "fulfilled" ? settled[0].value : [];
    const aspirasi = settled[1].status === "fulfilled" ? settled[1].value : [];
    const kb = settled[2].status === "fulfilled" ? settled[2].value : [];

    return ok({
      tiket: tiket.map(toTicketHit),
      aspirasi: aspirasi.map(toAspirasiHit),
      kb: kb.map(toKbHit),
    });
  }
}

function toTicketHit(row: TicketRowDTO): SearchHit {
  return {
    kind: "tiket",
    kode: row.kode,
    judul: row.judul,
    sub: row.kategori.label,
    href: `/tiket/${row.kode}`,
  };
}

function toAspirasiHit(row: AspirasiRowDTO): SearchHit {
  return {
    kind: "aspirasi",
    kode: row.kode,
    judul: row.judul,
    sub: row.lokasi ?? undefined,
    href: `/forum/${row.kode}`,
  };
}

function toKbHit(article: KbArticle): SearchHit {
  const json = article.toJSON();
  return {
    kind: "kb",
    judul: json.pertanyaan,
    sub: json.tag ?? undefined,
    href: `/kb?tab=bahan&highlight=${encodeURIComponent(json.id)}`,
  };
}

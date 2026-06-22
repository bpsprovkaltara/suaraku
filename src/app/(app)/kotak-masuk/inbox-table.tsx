"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Input,
  KpiCard,
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@bpsprovkaltara/design-system";

import { formatRelative } from "@/application/format";
import { STATUS_CONFIG } from "@/application/tickets/status";
import type { TicketStatus } from "@/core/entities/enums";
import { Icon } from "@/presentation/components/icon";
import {
  Avatar,
  TCat,
  TPriority,
  TStatus,
} from "@/presentation/components/ticket-atoms";
import { motion } from "motion/react";
import { fadeInUp, staggerContainer, transitionMedium } from "@/presentation/lib/motion";
import { TableRowsSkeleton } from "@/presentation/components/skeleton";
import { useKategoriList } from "@/presentation/hooks/use-kategori";
import {
  useInbox,
  useInboxStats,
  type InboxFilter,
} from "@/presentation/hooks/use-tickets";

type TabId = "terbuka" | "ditutup";
type StatusCardFilter =
  | "semua"
  | "baru"
  | "diproses"
  | "belumDitugaskan"
  | "selesai";

const PAGE_SIZE = 20;

const KPI_CARDS: {
  id: StatusCardFilter;
  title: string;
  helper: string;
  borderColor: string;
  statKey: "baru" | "diproses" | "belumDitugaskan" | "selesai";
}[] = [
  {
    id: "baru",
    title: "Tiket Baru",
    helper: "Perlu ditinjau",
    borderColor: `hsl(${STATUS_CONFIG.BARU.hsl})`,
    statKey: "baru",
  },
  {
    id: "diproses",
    title: "Sedang Diproses",
    helper: "Sedang dikerjakan",
    borderColor: `hsl(${STATUS_CONFIG.DIPROSES.hsl})`,
    statKey: "diproses",
  },
  {
    id: "belumDitugaskan",
    title: "Belum Ditugaskan",
    helper: "Menunggu assignee",
    borderColor: "hsl(var(--content-primary))",
    statKey: "belumDitugaskan",
  },
  {
    id: "selesai",
    title: "Selesai & Ditutup",
    helper: "Sudah selesai",
    borderColor: `hsl(${STATUS_CONFIG.SELESAI.hsl})`,
    statKey: "selesai",
  },
];

function buildInboxFilter(
  tab: TabId,
  statusCardFilter: StatusCardFilter,
  cat: string,
  page: number,
): InboxFilter {
  const filter: InboxFilter = {
    kategori: cat === "semua" ? undefined : cat,
    page,
    pageSize: PAGE_SIZE,
  };

  if (statusCardFilter === "baru") {
    filter.status = "BARU";
    return filter;
  }
  if (statusCardFilter === "diproses") {
    filter.status = "DIPROSES";
    return filter;
  }
  if (statusCardFilter === "belumDitugaskan") {
    filter.assignee = "none";
    return filter;
  }
  if (statusCardFilter === "selesai") {
    if (tab === "ditutup") {
      filter.status = "DITUTUP";
    } else {
      filter.status = "SELESAI";
    }
    return filter;
  }

  if (tab === "ditutup") {
    filter.status = "DITUTUP";
  } else {
    filter.statusNot = "DITUTUP";
  }

  return filter;
}

export function InboxTable({
  bidangId,
  subtitle,
}: {
  bidangId?: string | null;
  subtitle: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("terbuka");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("semua");
  const [page, setPage] = useState(1);
  const [statusCardFilter, setStatusCardFilter] =
    useState<StatusCardFilter>("semua");

  const inboxFilter = useMemo(
    () => buildInboxFilter(tab, statusCardFilter, cat, page),
    [tab, statusCardFilter, cat, page],
  );

  const {
    data: inbox,
    isLoading: rowsLoading,
    isError: rowsError,
  } = useInbox(inboxFilter);
  const { data: stats, isLoading: statsLoading } = useInboxStats();
  const { data: cats = [] } = useKategoriList({
    aktif: true,
    bidangId: bidangId ?? undefined,
  });

  function toggleStatusCard(id: StatusCardFilter) {
    setStatusCardFilter((prev) => (prev === id ? "semua" : id));
    setPage(1);
  }

  function handleTabChange(next: TabId) {
    setTab(next);
    setStatusCardFilter("semua");
    setPage(1);
  }

  function handleCatChange(value: string) {
    setCat(value);
    setPage(1);
  }

  const totalPages = inbox?.totalPages ?? 1;
  const total = inbox?.total ?? 0;

  const openCount = stats?.badges?.inboxOpen ?? 0;
  const closedCount = stats?.ditutup ?? 0;

  const shown = useMemo(() => {
    const list = inbox?.items ?? [];
    const needle = q.trim().toLowerCase();
    if (!needle) return list;
    return list.filter((t) =>
      (t.judul + t.kode).toLowerCase().includes(needle),
    );
  }, [inbox?.items, q]);

  const pageNumbers = useMemo(() => {
    const pages: number[] = [];
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    for (let i = start; i <= end; i += 1) pages.push(i);
    return pages;
  }, [page, totalPages]);

  return (
    <div>
      <div className="t-pagehead">
        <h1>Kotak Masuk Tiket</h1>
        <p>{subtitle}</p>
      </div>

      <div className="t-kpis">
        {KPI_CARDS.map((card) => {
          const active = statusCardFilter === card.id;

          return (
            <button
              key={card.id}
              type="button"
              className={`t-kpi-btn${active ? " is-active" : ""}`}
              aria-pressed={active}
              onClick={() => toggleStatusCard(card.id)}
            >
              <KpiCard
                title={card.title}
                value={
                  statsLoading ? "..." : String(stats?.[card.statKey] ?? 0)
                }
                helper={card.helper}
                style={{ borderLeftColor: card.borderColor }}
              />
            </button>
          );
        })}
      </div>

      <div className="t-filterbar">
        <div className="t-tabs">
          <button
            className={`t-tab${tab === "terbuka" ? " is-active" : ""}`}
            onClick={() => handleTabChange("terbuka")}
          >
            <Icon name="inbox" size={14} /> Terbuka{" "}
            <span className="t-tab__c">{openCount}</span>
          </button>
          <button
            className={`t-tab${tab === "ditutup" ? " is-active" : ""}`}
            onClick={() => handleTabChange("ditutup")}
          >
            <Icon name="check" size={14} /> Ditutup{" "}
            <span className="t-tab__c">{closedCount}</span>
          </button>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ width: 180, flexShrink: 0 }}>
          <Select value={cat} onValueChange={handleCatChange}>
            <SelectTrigger size="sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua kategori</SelectItem>
              {cats.map((c) => (
                <SelectItem key={c.slug} value={c.slug}>
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="t-search">
          <Icon name="search" size={14} className="t-search__ico" />
          <Input
            placeholder="Cari tiket…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ paddingLeft: 32, height: 36 }}
          />
        </div>
      </div>

      {rowsLoading ? (
        <TableRowsSkeleton rows={7} cols={5} />
      ) : rowsError ? (
        <div className="t-empty" style={{ padding: 40 }}>
          Kotak masuk tidak dapat dimuat.
        </div>
      ) : shown.length === 0 ? (
        <div className="t-empty" style={{ padding: 40 }}>
          {q.trim()
            ? "Tidak ada tiket yang cocok dengan pencarian."
            : "Tidak ada tiket yang cocok."}
        </div>
      ) : (
        <table className="t-mtable">
          <thead>
            <tr>
              <th>Tiket</th>
              <th>Kategori</th>
              <th>Prioritas</th>
              <th>Status</th>
              <th>Penanggung Jawab</th>
              <th>Diperbarui</th>
            </tr>
          </thead>
          <motion.tbody variants={staggerContainer} initial="initial" animate="animate">
            {shown.map((t) => (
              <motion.tr
                key={t.id}
                variants={fadeInUp}
                transition={transitionMedium}
                onClick={() => router.push(`/tiket/${t.kode}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    if (e.key === " ") e.preventDefault();
                    router.push(`/tiket/${t.kode}`);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Buka tiket ${t.kode}`}
                style={{ cursor: "pointer" }}
              >
                <td>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{t.judul}</div>
                  <div
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 11,
                      color: "hsl(var(--content-tertiary))",
                      marginTop: 2,
                    }}
                  >
                    <span
                      style={{
                        color: `hsl(${STATUS_CONFIG[t.status as TicketStatus].hsl})`,
                        marginRight: 4,
                      }}
                    >
                      <Icon
                        name={
                          t.status === "SELESAI" || t.status === "DITUTUP"
                            ? "checkCircle"
                            : "ticket"
                        }
                        size={11}
                        style={{ verticalAlign: -1 }}
                      />
                    </span>
                    {t.kode}
                  </div>
                </td>
                <td>
                  <TCat
                    label={t.kategori.label}
                    icon={t.kategori.icon}
                    bidangColor={t.kategori.bidangColor}
                  />
                </td>
                <td>
                  <TPriority level={t.prioritas} />
                </td>
                <td>
                  <TStatus status={t.status} size="sm" />
                </td>
                <td>
                  <Avatar
                    inisial={t.assignee?.inisial}
                    nama={t.assignee?.nama}
                    color={t.assignee?.bidangColor}
                    size={26}
                  />
                </td>
                <td
                  style={{
                    color: "hsl(var(--content-tertiary))",
                    fontSize: 12,
                    whiteSpace: "nowrap",
                  }}
                >
                  {formatRelative(t.updatedAt)}
                </td>
              </motion.tr>
            ))}
          </motion.tbody>
        </table>
      )}

      {!rowsLoading && !rowsError && total > 0 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "12px 4px 0",
          }}
        >
          <span
            style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))" }}
          >
            {total} tiket · halaman {page} dari {totalPages}
          </span>
          {totalPages > 1 && (
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (page > 1) setPage(page - 1);
                    }}
                    aria-disabled={page <= 1}
                    style={
                      page <= 1
                        ? { pointerEvents: "none", opacity: 0.5 }
                        : undefined
                    }
                  />
                </PaginationItem>
                {pageNumbers.map((n) => (
                  <PaginationItem key={n}>
                    <PaginationLink
                      href="#"
                      isActive={n === page}
                      onClick={(e) => {
                        e.preventDefault();
                        setPage(n);
                      }}
                    >
                      {n}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (page < totalPages) setPage(page + 1);
                    }}
                    aria-disabled={page >= totalPages}
                    style={
                      page >= totalPages
                        ? { pointerEvents: "none", opacity: 0.5 }
                        : undefined
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </div>
      )}
    </div>
  );
}

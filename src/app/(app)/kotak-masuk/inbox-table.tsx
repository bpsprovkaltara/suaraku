"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  EmptyState,
  Input,
  KpiCard,
  PageHeader,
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
import { TablePagination } from "@bpsprovkaltara/design-system";
import { shouldShowTablePagination } from "@/presentation/lib/design-system-adapters";
import { DEFAULT_PAGE_SIZE } from "@/presentation/lib/constants";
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

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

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
    helper: "Menunggu penugasan",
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
  search: string,
): InboxFilter {
  const filter: InboxFilter = {
    kategori: cat === "semua" ? undefined : cat,
    search: search.trim() || undefined,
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
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<TabId>("terbuka");
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [cat, setCat] = useState("semua");
  const [page, setPage] = useState(1);
  const [statusCardFilter, setStatusCardFilter] =
    useState<StatusCardFilter>("semua");
  const [lastKnownTotal, setLastKnownTotal] = useState<number | null>(null);

  const inboxFilter = useMemo(
    () => buildInboxFilter(tab, statusCardFilter, cat, page, q),
    [tab, statusCardFilter, cat, page, q],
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

  const total = inbox?.total ?? 0;

  const openCount = stats?.badges?.inboxOpen ?? 0;
  const closedCount = stats?.ditutup ?? 0;

  const shown = inbox?.items ?? [];

  // Kalau page lama jadi di luar rentang (mis. PAGE_SIZE berubah), balik ke halaman 1
  // alih-alih render halaman kosong. Adjust-during-render, bukan effect, supaya tidak
  // ada cascading render ekstra.
  if (!rowsLoading && !rowsError && total !== lastKnownTotal) {
    setLastKnownTotal(total);
    if (page > 1 && total > 0 && shown.length === 0) {
      setPage(1);
    }
  }

  return (
    <div>
      <div className="mb-[22px]">
        <PageHeader title="Kotak Masuk Tiket" description={subtitle} />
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
            type="button"
            className={`t-tab${tab === "terbuka" ? " is-active" : ""}`}
            onClick={() => handleTabChange("terbuka")}
          >
            <Icon name="inbox" size={14} /> Terbuka{" "}
            <span className="t-tab__c">{openCount}</span>
          </button>
          <button
            type="button"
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
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            style={{ paddingLeft: 32, height: 36 }}
          />
        </div>
      </div>

      {rowsLoading ? (
        <TableRowsSkeleton rows={7} cols={5} />
      ) : rowsError ? (
        <EmptyState
          illustration="error"
          title="Kotak masuk tidak dapat dimuat"
          description="Periksa koneksi Anda lalu coba lagi."
          compact
        />
      ) : shown.length === 0 ? (
        <EmptyState
          illustration={q.trim() ? "search" : "empty"}
          title={
            q.trim()
              ? "Tidak ada tiket yang cocok dengan pencarian"
              : "Tidak ada tiket yang cocok"
          }
          compact
        />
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

      {shouldShowTablePagination({ total, pageSize: PAGE_SIZE, loading: rowsLoading, error: rowsError }) && (
        <TablePagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}

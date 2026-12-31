"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { EmptyState } from "@/presentation/components/patterns/empty-state";
import { Label } from "@/presentation/components/ui/label";
import { PageHeader } from "@/presentation/components/ui/page-header";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/presentation/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/presentation/components/ui/select";

import { formatRelative } from "@/application/format";
import { STATUS_CONFIG } from "@/application/tickets/status";
import type { TicketStatus } from "@/core/entities/enums";
import { ListToolbar } from "@/presentation/components/patterns/list-toolbar";
import { DataTableCard } from "@/presentation/components/patterns/data-table-card";
import { Table, TableCell, TableHead, TableHeader, TableRow } from "@/presentation/components/ui/table";
import { TableEmpty } from "@/presentation/components/ui/table-empty";
import { Icon } from "@/presentation/components/icon";
import {
  Avatar,
  TCat,
  TPriority,
  TStatus,
} from "@/presentation/components/ticket-atoms";
import { MotionTableBody, MotionTableRow } from "@/presentation/components/motion-table";
import { fadeInUp, staggerContainer, transitionMedium } from "@/presentation/lib/motion";
import { TableRowsSkeleton } from "@/presentation/components/skeleton";
import { SlaBadge } from "@/presentation/components/sla-badge";
import {
  InboxSummary,
  type InboxSummaryFilter,
} from "@/presentation/components/inbox-summary";
import { TablePagination } from "@/presentation/components/ui/table-pagination";
import { shouldShowTablePagination } from "@/presentation/lib/design-system-adapters";
import { DEFAULT_PAGE_SIZE } from "@/presentation/lib/constants";
import { useKategoriList } from "@/presentation/hooks/use-kategori";
import {
  useInbox,
  useInboxStats,
  type InboxFilter,
} from "@/presentation/hooks/use-tickets";

type TabId = "terbuka" | "ditutup";
type StatusCardFilter = InboxSummaryFilter;

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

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

const ticketHref = (kode: string) => `/tiket/${kode}`;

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

  function resetFilters() {
    setQ("");
    setCat("semua");
    setStatusCardFilter("semua");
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
    <div className="t-daftar">
      <div className="mb-[22px]">
        <PageHeader title="Kotak Masuk Tiket" description={subtitle} />
      </div>

      <InboxSummary
        stats={stats}
        loading={statsLoading}
        active={statusCardFilter}
        onToggle={toggleStatusCard}
      />

      <div className="mb-4">
        <ListToolbar
          chips={
            <Tabs value={tab} onValueChange={(value) => handleTabChange(value as "terbuka" | "ditutup")}>
              <TabsList>
                <TabsTrigger value="terbuka" className="gap-1.5">
                  <Icon name="inbox" size={14} /> Terbuka{" "}
                  <span className="text-xs opacity-70">{openCount}</span>
                </TabsTrigger>
                <TabsTrigger value="ditutup" className="gap-1.5">
                  <Icon name="check" size={14} /> Ditutup{" "}
                  <span className="text-xs opacity-70">{closedCount}</span>
                </TabsTrigger>
              </TabsList>
            </Tabs>
          }
          search={{
            label: "Cari tiket",
            placeholder: "Cari tiket…",
            defaultValue: q,
            live: true,
            onSubmit: (value) => {
              setQ(value);
              setPage(1);
            },
          }}
          filters={
            <div className="space-y-1.5">
              <Label htmlFor="filter-kategori">Kategori</Label>
              <Select value={cat} onValueChange={handleCatChange}>
                <SelectTrigger id="filter-kategori" size="sm">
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
          }
          activeFilters={
            cat === "semua"
              ? []
              : [
                  {
                    key: "kategori",
                    label: `Kategori: ${cats.find((c) => c.slug === cat)?.label ?? cat}`,
                    onRemove: () => handleCatChange("semua"),
                  },
                ]
          }
          onReset={
            q || cat !== "semua" || statusCardFilter !== "semua" ? resetFilters : undefined
          }
          summary={inbox ? `${total.toLocaleString("id-ID")} tiket` : undefined}
        />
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
      ) : (
        <DataTableCard
          footer={
            shouldShowTablePagination({ total, pageSize: PAGE_SIZE, loading: rowsLoading, error: rowsError }) && (
              <TablePagination
                page={page}
                pageSize={PAGE_SIZE}
                total={total}
                onPageChange={setPage}
              />
            )
          }
        >
          <Table className="t-mtable">
            <TableHeader>
              <TableRow>
                <TableHead>Tiket</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Prioritas</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Penanggung Jawab</TableHead>
                <TableHead>Diperbarui</TableHead>
              </TableRow>
            </TableHeader>
            <MotionTableBody variants={staggerContainer} initial="initial" animate="animate">
              {shown.length === 0 && (
                <TableEmpty
                  colSpan={6}
                  title={
                    q ? "Tidak ada tiket yang cocok dengan pencarian" : "Tidak ada tiket yang cocok"
                  }
                />
              )}
              {shown.map((t) => (
                <MotionTableRow
                  key={t.id}
                  variants={fadeInUp}
                  transition={transitionMedium}
                  // Klik baris untuk mouse; keyboard dan pembaca layar memakai tautan judul, jadi baris tetap baris tabel.
                  onClick={() => router.push(ticketHref(t.kode))}
                  style={{ cursor: "pointer" }}
                >
                  <TableCell>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      <Link href={ticketHref(t.kode)} onClick={(e) => e.stopPropagation()}>
                        {t.judul}
                      </Link>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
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
                  </TableCell>
                  <TableCell>
                    <TCat
                      label={t.kategori.label}
                      icon={t.kategori.icon}
                      bidangColor={t.kategori.bidangColor}
                    />
                  </TableCell>
                  <TableCell>
                    <TPriority level={t.prioritas} />
                  </TableCell>
                  <TableCell>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 4 }}>
                      <TStatus status={t.status} size="sm" />
                      <SlaBadge status={t.status} sla={t.sla} onlyAttention />
                    </div>
                  </TableCell>
                  <TableCell>
                    <Avatar
                      inisial={t.assignee?.inisial}
                      nama={t.assignee?.nama}
                      color={t.assignee?.bidangColor}
                      size={26}
                    />
                  </TableCell>
                  <TableCell
                    style={{
                      color: "hsl(var(--content-tertiary))",
                      fontSize: 12,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatRelative(t.updatedAt)}
                  </TableCell>
                </MotionTableRow>
              ))}
            </MotionTableBody>
          </Table>
        </DataTableCard>
      )}

    </div>
  );
}

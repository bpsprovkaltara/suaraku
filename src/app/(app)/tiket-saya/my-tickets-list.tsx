"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { EmptyState } from "@/presentation/components/patterns/empty-state";
import { Input } from "@/presentation/components/ui/input";
import { PageHeader } from "@/presentation/components/ui/page-header";
import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/presentation/components/ui/tabs";

import { formatRelative } from "@/application/format";
import type { TicketRowDTO } from "@/core/repositories/ITicketRepository";
import { Icon } from "@/presentation/components/icon";
import { StaggerItem, StaggerList } from "@/presentation/components/fade-in";
import { Stars, TCat, TStatus } from "@/presentation/components/ticket-atoms";
import { TablePagination } from "@/presentation/components/ui/table-pagination";
import { DEFAULT_PAGE_SIZE } from "@/presentation/lib/constants";
import { useMyTickets } from "@/presentation/hooks/use-tickets";

type FilterId = "semua" | "aktif" | "selesai";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

const isActive = (s: TicketRowDTO["status"]) => s !== "DITUTUP";
const isDone = (s: TicketRowDTO["status"]) => s === "SELESAI" || s === "DITUTUP";

export function MyTicketsList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [filter, setFilter] = useState<FilterId>("semua");
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [page, setPage] = useState(1);
  const { data: tickets = [], isLoading, isError } = useMyTickets({
    search: q.trim() || undefined,
  });

  const filters = useMemo(
    () => [
      { id: "semua" as const, label: "Semua", n: tickets.length },
      { id: "aktif" as const, label: "Aktif", n: tickets.filter((t) => isActive(t.status)).length },
      { id: "selesai" as const, label: "Selesai", n: tickets.filter((t) => isDone(t.status)).length },
    ],
    [tickets],
  );

  const matched = useMemo(() => {
    return tickets.filter((t) =>
      filter === "semua" ? true : filter === "aktif" ? isActive(t.status) : isDone(t.status),
    );
  }, [tickets, filter]);

  function changeFilter(id: FilterId) {
    setFilter(id);
    setPage(1);
  }

  function changeQuery(value: string) {
    setQ(value);
    setPage(1);
  }

  const total = matched.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const shown = matched.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const searching = q.trim().length > 0;

  return (
    <div>
      <div className="mb-[22px]">
        <PageHeader
          title="Tiket Saya"
          description="Pantau laporan yang Anda buat dan berikan konfirmasi penutupan."
          action={
            <Button onClick={() => router.push("/buat")}>
              <Icon name="plus" size={16} /> Buat Tiket
            </Button>
          }
        />
      </div>

      <div className="t-filterbar">
        <Tabs value={filter} onValueChange={(value) => changeFilter(value as FilterId)}>
          <TabsList>
            {filters.map((f) => (
              <TabsTrigger key={f.id} value={f.id}>
                {f.label} <span className="ml-1 text-xs opacity-70">{f.n}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div style={{ flex: 1 }} />
        <div className="t-search">
          <Icon name="search" size={14} className="t-search__ico" />
          <Input
            placeholder="Cari judul, kode, kategori…"
            value={q}
            onChange={(e) => changeQuery(e.target.value)}
            style={{ paddingLeft: 32, paddingRight: searching ? 32 : undefined, height: 36 }}
          />
          {searching && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => changeQuery("")}
              className="t-search__clear"
            >
              <Icon name="x" size={14} />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="t-tklist" aria-hidden>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="t-tkcard t-tkcard--skeleton">
              <div className="t-tkcard__main">
                <div className="t-skel" style={{ width: 90, height: 11 }} />
                <div className="t-skel" style={{ width: "55%", height: 15, margin: "8px 0 10px" }} />
                <div className="t-skel" style={{ width: 180, height: 20 }} />
              </div>
              <div className="t-skel" style={{ width: 60, height: 12 }} />
            </div>
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          illustration="error"
          title="Tiket tidak dapat dimuat"
          description="Periksa koneksi Anda lalu coba lagi."
          compact
        />
      ) : total === 0 ? (
        searching || filter !== "semua" ? (
          <EmptyState
            illustration="search"
            title="Tidak ada tiket yang cocok"
            description="Coba ubah kata kunci atau filter."
            compact
            action={{
              label: "Reset filter",
              onClick: () => {
                setQ("");
                changeFilter("semua");
              },
              variant: "ghost",
            }}
          />
        ) : (
          <EmptyState
            illustration="empty"
            title="Belum ada tiket"
            description="Laporan yang Anda buat akan muncul di sini."
            compact
            action={{
              label: "Buat Tiket",
              onClick: () => router.push("/buat"),
            }}
          />
        )
      ) : (
        <>
          {/* Kunci per filter/halaman: daftar memudar ulang (stagger maks. 6) saat isinya berganti. */}
          <StaggerList key={`${filter}-${safePage}`} className="t-tklist">
            {shown.map((t) => (
              <StaggerItem key={t.id}>
              <Link href={`/tiket/${t.kode}`} className="t-tkcard">
                <div className="t-tkcard__main">
                  <div className="t-tkcard__id">{t.kode}</div>
                  <div className="t-tkcard__title">{t.judul}</div>
                  <div className="t-tkcard__meta">
                    <TStatus status={t.status} size="sm" />
                    <TCat
                      label={t.kategori.label}
                      icon={t.kategori.icon}
                      bidangColor={t.kategori.bidangColor}
                    />
                    {t.status === "SELESAI" && (
                      <span
                        className="t-nudge"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontWeight: 600,
                        }}
                      >
                        <Icon name="star" size={12} /> Perlu konfirmasi & penilaian
                      </span>
                    )}
                    {t.rating != null && <Stars value={t.rating} size={13} />}
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-end",
                    gap: 8,
                  }}
                >
                  <span className="t-tkcard__time">{formatRelative(t.updatedAt)}</span>
                  <Icon
                    name="chevronRight"
                    size={16}
                    style={{ color: "hsl(var(--content-tertiary))" }}
                  />
                </div>
              </Link>
              </StaggerItem>
            ))}
          </StaggerList>

          {totalPages > 1 && (
            <TablePagination
              page={safePage}
              pageSize={PAGE_SIZE}
              total={total}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button, Input } from "@bpsprovkaltara/design-system";

import { formatRelative } from "@/application/format";
import type { TicketRowDTO } from "@/core/repositories/ITicketRepository";
import { Icon } from "@/presentation/components/icon";
import { StaggerItem, StaggerList } from "@/presentation/components/fade-in";
import { Stars, TCat, TStatus } from "@/presentation/components/ticket-atoms";
import { TablePagination } from "@/presentation/components/table-pagination";
import { useMyTickets } from "@/presentation/hooks/use-tickets";

type FilterId = "semua" | "aktif" | "selesai";

const PAGE_SIZE = 8;

const isActive = (s: TicketRowDTO["status"]) => s !== "DITUTUP";
const isDone = (s: TicketRowDTO["status"]) => s === "SELESAI" || s === "DITUTUP";

export function MyTicketsList() {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterId>("semua");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const { data: tickets = [], isLoading, isError } = useMyTickets();

  const filters = useMemo(
    () => [
      { id: "semua" as const, label: "Semua", n: tickets.length },
      { id: "aktif" as const, label: "Aktif", n: tickets.filter((t) => isActive(t.status)).length },
      { id: "selesai" as const, label: "Selesai", n: tickets.filter((t) => isDone(t.status)).length },
    ],
    [tickets],
  );

  const matched = useMemo(() => {
    const byTab = tickets.filter((t) =>
      filter === "semua" ? true : filter === "aktif" ? isActive(t.status) : isDone(t.status),
    );
    const needle = q.trim().toLowerCase();
    if (!needle) return byTab;
    return byTab.filter((t) =>
      (t.judul + " " + t.kode + " " + t.kategori.label).toLowerCase().includes(needle),
    );
  }, [tickets, filter, q]);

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
      <div
        className="t-pagehead"
        style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}
      >
        <div>
          <h1>Tiket Saya</h1>
          <p>Pantau laporan yang Anda buat dan berikan konfirmasi penutupan.</p>
        </div>
        <Button onClick={() => router.push("/buat")}>
          <Icon name="plus" size={16} /> Buat Tiket
        </Button>
      </div>

      <div className="t-filterbar">
        <div className="t-tabs">
          {filters.map((f) => (
            <button
              key={f.id}
              className={`t-tab${filter === f.id ? " is-active" : ""}`}
              onClick={() => changeFilter(f.id)}
            >
              {f.label} <span className="t-tab__c">{f.n}</span>
            </button>
          ))}
        </div>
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
        <div className="t-empty">
          <div className="t-empty__ico">
            <Icon name="alert" size={24} />
          </div>
          <div className="t-empty__title">Tiket tidak dapat dimuat.</div>
          <div className="t-empty__sub">Periksa koneksi Anda lalu coba lagi.</div>
        </div>
      ) : total === 0 ? (
        searching || filter !== "semua" ? (
          <div className="t-empty">
            <div className="t-empty__ico">
              <Icon name="search" size={24} />
            </div>
            <div className="t-empty__title">Tidak ada tiket yang cocok.</div>
            <div className="t-empty__sub">Coba ubah kata kunci atau filter.</div>
            <div style={{ marginTop: 16 }}>
              <Button
                variant="ghost"
                onClick={() => {
                  setQ("");
                  changeFilter("semua");
                }}
              >
                <Icon name="x" size={15} /> Reset filter
              </Button>
            </div>
          </div>
        ) : (
          <div className="t-empty">
            <div className="t-empty__ico">
              <Icon name="ticket" size={24} />
            </div>
            <div className="t-empty__title">Belum ada tiket.</div>
            <div className="t-empty__sub">Laporan yang Anda buat akan muncul di sini.</div>
            <div style={{ marginTop: 16 }}>
              <Button onClick={() => router.push("/buat")}>
                <Icon name="plus" size={15} /> Buat Tiket
              </Button>
            </div>
          </div>
        )
      ) : (
        <>
          <StaggerList className="t-tklist">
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
                      <span className="t-nudge">Perlu konfirmasi Anda</span>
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

          <TablePagination
            page={safePage}
            totalPages={totalPages}
            total={total}
            unit="tiket"
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}

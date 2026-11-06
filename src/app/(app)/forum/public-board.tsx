"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { PageHeader } from "@/presentation/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/presentation/components/ui/select";

import { formatRelative } from "@/application/format";
import { Icon } from "@/presentation/components/icon";
import { StaggerItem, StaggerList } from "@/presentation/components/fade-in";
import { TablePagination } from "@/presentation/components/ui/table-pagination";
import { DEFAULT_PAGE_SIZE } from "@/presentation/lib/constants";
import { shouldShowTablePagination } from "@/presentation/lib/design-system-adapters";
import { useAspirasiList } from "@/presentation/hooks/use-aspirasi";

const PAGE_SIZE = DEFAULT_PAGE_SIZE;

type Sort = "terpopuler" | "terbaru";
type Range = "7" | "30" | "90";

export function PublicBoard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [sort, setSort] = useState<Sort>("terpopuler");
  const [range, setRange] = useState<Range | undefined>(undefined);
  const [lastKnownTotal, setLastKnownTotal] = useState<number | null>(null);
  const { data, isLoading, isError } = useAspirasiList({
    q: q.trim() || undefined,
    page,
    pageSize: PAGE_SIZE,
    sort,
    range,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  // Kalau page lama jadi di luar rentang (mis. PAGE_SIZE berubah), balik ke halaman 1
  // alih-alih render halaman kosong. Adjust-during-render, bukan effect.
  if (!isLoading && !isError && total !== lastKnownTotal) {
    setLastKnownTotal(total);
    if (page > 1 && total > 0 && items.length === 0) {
      setPage(1);
    }
  }

  return (
    <div>
      <div className="mb-[22px]">
        <PageHeader
          title="Forum Aspirasi"
          description="Aspirasi terbuka dari seluruh pegawai. Beri dukungan dan ikut berdiskusi."
          action={
            <Button onClick={() => router.push("/forum/buat")}>
              <Icon name="plus" size={15} /> Buat Aspirasi
            </Button>
          }
        />
      </div>

      {/* Filter toolbar */}
      <div className="t-filterbar">
        <div style={{ width: 150, flexShrink: 0 }}>
          <Select
            value={sort}
            onValueChange={(v) => {
              setSort(v as Sort);
              setPage(1);
            }}
          >
            <SelectTrigger size="sm" aria-label="Urutkan">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="terpopuler">Terpopuler</SelectItem>
              <SelectItem value="terbaru">Terbaru</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div style={{ width: 150, flexShrink: 0 }}>
          <Select
            value={range ?? "semua"}
            onValueChange={(v) => {
              setRange(v === "semua" ? undefined : (v as Range));
              setPage(1);
            }}
          >
            <SelectTrigger size="sm" aria-label="Rentang waktu">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua waktu</SelectItem>
              <SelectItem value="7">7 hari terakhir</SelectItem>
              <SelectItem value="30">30 hari terakhir</SelectItem>
              <SelectItem value="90">90 hari terakhir</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="t-search" style={{ flex: 1, minWidth: 200 }}>
          <Icon name="search" size={14} className="t-search__ico" />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari aspirasi berdasarkan judul atau isi…"
            style={{ paddingLeft: 32, paddingRight: q.trim() ? 32 : undefined, height: 36 }}
          />
          {q.trim() && (
            <button
              type="button"
              aria-label="Hapus pencarian"
              onClick={() => setQ("")}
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
          <div className="t-empty__title">Aspirasi tidak dapat dimuat.</div>
          <div className="t-empty__sub">Periksa koneksi Anda lalu coba lagi.</div>
        </div>
      ) : items.length === 0 ? (
        <div className="t-empty">
          <div className="t-empty__ico">
            <Icon name="messageCircle" size={24} />
          </div>
          <div className="t-empty__title">
            {q.trim() ? "Tidak ada aspirasi yang cocok." : "Belum ada aspirasi."}
          </div>
          <div className="t-empty__sub">
            {q.trim() ? "Coba kata kunci lain." : "Jadilah yang pertama membuat aspirasi."}
          </div>
        </div>
      ) : (
        <>
          <StaggerList className="t-tklist">
            {items.map((a) => (
              <StaggerItem key={a.id}>
                <Link href={`/forum/${a.kode}`} className="t-tkcard">
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      minWidth: 48,
                      padding: "0 8px 0 0",
                      color: "hsl(var(--content-secondary))",
                    }}
                  >
                    <Icon name="caretUp" size={18} />
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{a.voteCount}</span>
                  </div>
                  <div className="t-tkcard__main">
                    <div className="t-tkcard__id">{a.kode}</div>
                    <div className="t-tkcard__title">{a.judul}</div>
                    <div className="t-tkcard__meta">
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: 12.5,
                          color: "hsl(var(--content-tertiary))",
                        }}
                      >
                        <Icon name="messageCircle" size={14} /> {a.commentCount} komentar
                      </span>
                      <span style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))" }}>
                        oleh {a.pelapor.nama}
                      </span>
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
                    <span className="t-tkcard__time">{formatRelative(a.createdAt)}</span>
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

          {shouldShowTablePagination({ total, pageSize: PAGE_SIZE, loading: isLoading, error: isError }) && (
            <TablePagination
              page={data?.page ?? 1}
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

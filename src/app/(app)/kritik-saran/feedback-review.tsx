"use client";

import { useMemo, useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { KpiCard } from "@/presentation/components/ui/kpi-card";
import { PageHeader } from "@/presentation/components/ui/page-header";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/presentation/components/ui/select";

import { Icon } from "@/presentation/components/icon";
import type { AnonFeedbackDTO } from "@/presentation/hooks/use-anon-feedback";
import { useAnonFeedbackList } from "@/presentation/hooks/use-anon-feedback";
import { useFeedbackKategoriList } from "@/presentation/hooks/use-feedback-kategori";
import { FADE_IN } from "@/presentation/lib/motion-classes";

type SortOrder = "newest" | "oldest";
type Range = "all" | "7" | "30" | "90";

const DAY_MS = 24 * 60 * 60 * 1000;

function filterByRange(rows: AnonFeedbackDTO[], range: Range): AnonFeedbackDTO[] {
  if (range === "all") return rows;
  const cutoff = Date.now() - Number(range) * DAY_MS;
  return rows.filter((d) => new Date(d.createdAt).getTime() >= cutoff);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function computeSummary(data: AnonFeedbackDTO[]) {
  const thirtyDaysAgo = Date.now() - 30 * DAY_MS;
  const recentCount = data.filter((d) => new Date(d.createdAt).getTime() >= thirtyDaysAgo).length;

  const kategoriCounts = new Map<string, number>();
  for (const item of data) {
    const kat = item.kategoriBebas ?? "Lainnya";
    kategoriCounts.set(kat, (kategoriCounts.get(kat) ?? 0) + 1);
  }

  const distinctKategori = [...new Set(data.map((d) => d.kategoriBebas).filter(Boolean) as string[])];

  let topKategori = "—";
  let topCount = 0;
  for (const [kat, count] of kategoriCounts) {
    if (count > topCount) {
      topCount = count;
      topKategori = kat;
    }
  }

  return {
    total: data.length,
    distinctKategoriCount: distinctKategori.length,
    recentCount,
    topKategori,
    topCount,
    kategoriCounts,
  };
}

function ReviewSkeleton() {
  return (
    <>
      <div className="t-kpis">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="t-skel t-skel--kpi" />
        ))}
      </div>
      <div className="t-feed">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="t-skel t-skel--card" />
        ))}
      </div>
    </>
  );
}

export function FeedbackReview() {
  const { data, isLoading, isError, error } = useAnonFeedbackList();
  const { data: managedKategori = [] } = useFeedbackKategoriList({ aktif: true });
  const [activeFilter, setActiveFilter] = useState<string>("Semua");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [range, setRange] = useState<Range>("all");

  const summary = useMemo(() => (data ? computeSummary(data) : null), [data]);

  const distinctKategori = useMemo(() => {
    const cats = new Set<string>();
    for (const k of managedKategori) cats.add(k.label);
    if (data) {
      for (const d of data) {
        if (d.kategoriBebas) cats.add(d.kategoriBebas);
      }
    }
    return Array.from(cats).sort();
  }, [data, managedKategori]);

  const filterOptions = ["Semua", ...distinctKategori];

  const bars = useMemo(() => {
    if (!summary || summary.total === 0) return [];
    return [...summary.kategoriCounts.entries()]
      .map(([k, c]) => ({ k, c, pct: Math.round((c / summary.total) * 100) }))
      .sort((a, b) => b.c - a.c);
  }, [summary]);

  const shown = useMemo(() => {
    if (!data) return [];

    let rows = activeFilter === "Semua"
      ? data
      : data.filter((d) => d.kategoriBebas === activeFilter);

    rows = filterByRange(rows, range);

    const needle = search.trim().toLowerCase();
    if (needle) {
      rows = rows.filter((d) => d.isi.toLowerCase().includes(needle));
    }

    return [...rows].sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return sortOrder === "newest" ? diff : -diff;
    });
  }, [data, activeFilter, search, sortOrder, range]);

  const hasActiveFilters =
    activeFilter !== "Semua" || search.trim().length > 0 || range !== "all";

  function resetFilters() {
    setActiveFilter("Semua");
    setSearch("");
    setRange("all");
  }

  return (
    <div>
      <div className="mb-[22px]">
        <PageHeader
          title="Tinjau Ide dan Masukan"
          description="Masukan anonim dari seluruh pegawai — tanpa identitas, tanpa jejak."
        />
      </div>

      {isLoading && <ReviewSkeleton />}

      {isError && (
        <div className="t-empty">
          <div className="t-empty__ico">
            <Icon name="alert" size={24} />
          </div>
          <div className="t-empty__title">
            {error instanceof Error ? error.message : "Gagal memuat data."}
          </div>
          <div className="t-empty__sub">Coba muat ulang halaman.</div>
        </div>
      )}

      {!isLoading && !isError && data && summary && (
        <div className={FADE_IN}>
          <div className="t-kpis">
            <KpiCard
              title="Total Masukan"
              value={String(summary.total)}
              helper="Sepanjang waktu"
            />
            <KpiCard
              title="Kategori Unik"
              value={String(summary.distinctKategoriCount)}
              helper="Topik berbeda"
            />
            <KpiCard
              title="30 Hari Terakhir"
              value={String(summary.recentCount)}
              helper="Masukan terbaru"
            />
            <KpiCard
              title="Kategori Terbanyak"
              value={summary.topKategori}
              helper={summary.topCount > 0 ? `${summary.topCount} masukan` : "Belum ada data"}
            />
          </div>

          {bars.length > 0 && (
            <div className="t-dist">
              <div className="t-dist__head">
                <Icon name="chart" size={14} /> Distribusi Kategori
              </div>
              {bars.map((b) => (
                <button
                  key={b.k}
                  type="button"
                  className={`t-distrow${activeFilter === b.k ? " is-sel" : ""}`}
                  onClick={() => setActiveFilter(activeFilter === b.k ? "Semua" : b.k)}
                >
                  <span className="t-distrow__label">{b.k}</span>
                  <span className="t-distrow__track">
                    <span className="t-distrow__fill" style={{ width: `${b.pct}%` }} />
                  </span>
                  <span className="t-distrow__val">
                    {b.c} · {b.pct}%
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="t-filterbar">
            {distinctKategori.length > 0 && (
              <div className="t-priorow t-priorow--wrap">
                {filterOptions.map((opt) => {
                  const count = opt === "Semua"
                    ? data.length
                    : summary.kategoriCounts.get(opt) ?? 0;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={activeFilter === opt}
                      className={`t-priochip t-priochip--compact${activeFilter === opt ? " is-sel" : ""}`}
                      onClick={() => setActiveFilter(opt)}
                    >
                      {opt}
                      <span className="t-chipcount">{count}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <div style={{ flex: 1, minWidth: 0 }} />
            <div style={{ width: 130, flexShrink: 0 }}>
              <Select value={range} onValueChange={(v) => setRange(v as Range)}>
                <SelectTrigger size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua waktu</SelectItem>
                  <SelectItem value="7">7 hari terakhir</SelectItem>
                  <SelectItem value="30">30 hari terakhir</SelectItem>
                  <SelectItem value="90">90 hari terakhir</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div style={{ width: 140, flexShrink: 0 }}>
              <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as SortOrder)}>
                <SelectTrigger size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Terbaru dulu</SelectItem>
                  <SelectItem value="oldest">Terlama dulu</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="t-search">
              <Icon name="search" size={14} className="t-search__ico" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari isi masukan…"
                style={{ paddingLeft: 32, paddingRight: search.trim() ? 32 : undefined, height: 36 }}
              />
              {search.trim() && (
                <button
                  type="button"
                  aria-label="Hapus pencarian"
                  onClick={() => setSearch("")}
                  className="t-search__clear"
                >
                  <Icon name="x" size={14} />
                </button>
              )}
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                className="t-filterclear"
                onClick={resetFilters}
                aria-label="Reset semua filter"
              >
                <Icon name="x" size={12} />
                Reset
              </button>
            )}
            <span className="t-filtercount">
              {shown.length} / {data.length}
            </span>
          </div>

          {shown.length === 0 ? (
            hasActiveFilters ? (
              <div className="t-empty">
                <div className="t-empty__ico">
                  <Icon name="search" size={24} />
                </div>
                <div className="t-empty__title">Tidak ada masukan yang cocok.</div>
                <div className="t-empty__sub">Coba ubah kata kunci atau filter.</div>
                <div style={{ marginTop: 16 }}>
                  <Button variant="ghost" onClick={resetFilters}>
                    <Icon name="x" size={15} /> Reset filter
                  </Button>
                </div>
              </div>
            ) : (
              <div className="t-empty">
                <div className="t-empty__ico">
                  <Icon name="inbox" size={24} />
                </div>
                <div className="t-empty__title">Belum ada masukan.</div>
                <div className="t-empty__sub">Masukan anonim akan muncul di sini.</div>
              </div>
            )
          ) : (
            <div className="t-feed">
              {shown.map((item, index) => (
                <article className="t-fcard" key={index}>
                  <div className="t-fcard__top">
                    {item.kategoriBebas ? (
                      <span className="t-labelchip">{item.kategoriBebas}</span>
                    ) : (
                      <span className="t-labelchip t-labelchip--outline">Tanpa kategori</span>
                    )}
                    <span className="t-fcard__date">
                      <Icon name="calendar" size={12} />
                      {formatDate(item.createdAt)}
                    </span>
                  </div>
                  <p className="t-fcard__body">{item.isi}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

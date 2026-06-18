"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Input, KpiCard } from "@bpsprovkaltara/design-system";

import { formatRelative } from "@/application/format";
import { STATUS_CONFIG } from "@/application/tickets/status";
import { Icon } from "@/presentation/components/icon";
import {
  Avatar,
  TCat,
  TPriority,
  TStatus,
} from "@/presentation/components/ticket-atoms";
import { useKategoriList } from "@/presentation/hooks/use-kategori";
import { useInbox, useInboxStats } from "@/presentation/hooks/use-tickets";

type TabId = "terbuka" | "ditutup";

export function InboxTable({
  bidangId,
  subtitle,
}: {
  bidangId?: string | null;
  subtitle: string;
}) {
  const [tab, setTab] = useState<TabId>("terbuka");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("semua");
  const { data: rows = [], isLoading: rowsLoading, isError: rowsError } = useInbox({
    kategori: cat === "semua" ? undefined : cat,
  });
  const { data: stats, isLoading: statsLoading } = useInboxStats();
  const { data: cats = [] } = useKategoriList({
    aktif: true,
    bidangId: bidangId ?? undefined,
  });

  const openCount = rows.filter((t) => t.status !== "DITUTUP").length;
  const closedCount = rows.filter((t) => t.status === "DITUTUP").length;

  const shown = useMemo(() => {
    let r = rows.filter((t) =>
      tab === "terbuka" ? t.status !== "DITUTUP" : t.status === "DITUTUP",
    );
    if (cat !== "semua") r = r.filter((t) => t.kategori.slug === cat);
    const needle = q.trim().toLowerCase();
    if (needle) r = r.filter((t) => (t.judul + t.kode).toLowerCase().includes(needle));
    return r;
  }, [rows, tab, cat, q]);

  return (
    <div>
      <div className="t-pagehead">
        <h1>Kotak Masuk Tiket</h1>
        <p>{subtitle}</p>
      </div>

      <div className="t-kpis">
        <KpiCard title="Tiket Baru" value={statsLoading ? "..." : String(stats?.baru ?? 0)} helper="Perlu ditinjau" />
        <KpiCard title="Sedang Diproses" value={statsLoading ? "..." : String(stats?.diproses ?? 0)} />
        <KpiCard title="Belum Ditugaskan" value={statsLoading ? "..." : String(stats?.belumDitugaskan ?? 0)} />
        <KpiCard title="Selesai & Ditutup" value={statsLoading ? "..." : String(stats?.selesai ?? 0)} />
      </div>

      <div className="t-issbar">
        <div className="t-tabs">
          <button
            className={`t-tab${tab === "terbuka" ? " is-active" : ""}`}
            onClick={() => setTab("terbuka")}
          >
            <Icon name="inbox" size={14} /> Terbuka <span className="t-tab__c">{openCount}</span>
          </button>
          <button
            className={`t-tab${tab === "ditutup" ? " is-active" : ""}`}
            onClick={() => setTab("ditutup")}
          >
            <Icon name="check" size={14} /> Ditutup <span className="t-tab__c">{closedCount}</span>
          </button>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ width: 220 }}>
          <Input
            placeholder="Cari tiket…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          style={{
            height: 36,
            border: "1.5px solid hsl(var(--border-default))",
            borderRadius: "var(--radius-md)",
            padding: "0 10px",
            fontSize: 13,
            fontFamily: "var(--font-sans)",
            color: "hsl(var(--content-primary))",
            background: "hsl(var(--surface-raised))",
          }}
        >
          <option value="semua">Semua kategori</option>
          {cats.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="t-isstable">
        {rowsLoading ? (
          <div className="t-empty" style={{ padding: 40 }}>
            Memuat tiket...
          </div>
        ) : rowsError ? (
          <div className="t-empty" style={{ padding: 40 }}>
            Kotak masuk tidak dapat dimuat.
          </div>
        ) : shown.length === 0 ? (
          <div className="t-empty" style={{ padding: 40 }}>
            Tidak ada tiket yang cocok.
          </div>
        ) : (
          shown.map((t) => {
            const done = t.status === "SELESAI" || t.status === "DITUTUP";
            return (
              <Link key={t.id} href={`/tiket/${t.kode}`} className="t-issrow">
                <span
                  className="t-issrow__icon"
                  style={{ color: `hsl(${STATUS_CONFIG[t.status].hsl})` }}
                >
                  <Icon name={done ? "checkCircle" : "ticket"} size={17} />
                </span>
                <div className="t-issrow__main">
                  <div className="t-issrow__title">{t.judul}</div>
                  <div className="t-issrow__sub">
                    <span style={{ fontFamily: "var(--font-mono)" }}>{t.kode}</span>
                    <span className="t-dot-sep" />
                    <span>diperbarui {formatRelative(t.updatedAt)}</span>
                    <TCat
                      label={t.kategori.label}
                      icon={t.kategori.icon}
                      bidangColor={t.kategori.bidangColor}
                    />
                  </div>
                </div>
                <div className="t-issrow__right">
                  <TPriority level={t.prioritas} />
                  <TStatus status={t.status} size="sm" />
                  <Avatar
                    inisial={t.assignee?.inisial}
                    nama={t.assignee?.nama}
                    color={t.assignee?.bidangColor}
                    size={26}
                  />
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}

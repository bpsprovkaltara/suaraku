"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge, Button } from "@bpsprovkaltara/design-system";

import { formatRelative } from "@/application/format";
import type { TicketRowDTO } from "@/core/repositories/ITicketRepository";
import { Icon } from "@/presentation/components/icon";
import { Stars, TCat, TStatus } from "@/presentation/components/ticket-atoms";
import { useMyTickets } from "@/presentation/hooks/use-tickets";

type FilterId = "semua" | "aktif" | "selesai";

const isActive = (s: TicketRowDTO["status"]) => s !== "DITUTUP";
const isDone = (s: TicketRowDTO["status"]) => s === "SELESAI" || s === "DITUTUP";

export function MyTicketsList() {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterId>("semua");
  const { data: tickets = [], isLoading, isError } = useMyTickets();

  const filters = useMemo(
    () => [
      { id: "semua" as const, label: "Semua", n: tickets.length },
      { id: "aktif" as const, label: "Aktif", n: tickets.filter((t) => isActive(t.status)).length },
      { id: "selesai" as const, label: "Selesai", n: tickets.filter((t) => isDone(t.status)).length },
    ],
    [tickets],
  );

  const shown = tickets.filter((t) =>
    filter === "semua" ? true : filter === "aktif" ? isActive(t.status) : isDone(t.status),
  );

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

      <div className="t-tabs" style={{ marginBottom: 16 }}>
        {filters.map((f) => (
          <button
            key={f.id}
            className={`t-tab${filter === f.id ? " is-active" : ""}`}
            onClick={() => setFilter(f.id)}
          >
            {f.label} <span className="t-tab__c">{f.n}</span>
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="t-panel" style={{ padding: 18 }}>Memuat tiket...</div>
      ) : isError ? (
        <div className="t-panel" style={{ padding: 18 }}>Tiket tidak dapat dimuat.</div>
      ) : shown.length === 0 ? (
        <div className="t-empty">Tidak ada tiket pada kategori ini.</div>
      ) : (
        <div className="t-tklist">
          {shown.map((t) => (
            <Link key={t.id} href={`/tiket/${t.kode}`} className="t-tkcard">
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
                    <Badge variant="secondary">Perlu konfirmasi Anda</Badge>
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
          ))}
        </div>
      )}
    </div>
  );
}

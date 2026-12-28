"use client";

import { useMemo, useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { KpiCard } from "@/presentation/components/ui/kpi-card";
import { PageHeader } from "@/presentation/components/ui/page-header";
import { useToast } from "@/presentation/hooks/use-toast";

import { Icon } from "@/presentation/components/icon";
import type { IconName } from "@/presentation/components/icon";
import type { WaStatus } from "@/core/entities/enums";
import {
  useRetryWaNotification,
  useWaNotifications,
  type WaNotificationDTO,
} from "@/presentation/hooks/use-wa-notifications";
import { ApiClientError } from "@/presentation/lib/api-client";
import { FADE_IN } from "@/presentation/lib/motion-classes";

type StatusMeta = { label: string; icon: IconName; tone: string };

const STATUS_META: Record<WaStatus, StatusMeta> = {
  SENT: { label: "Terkirim", icon: "checkCircle", tone: "var(--feedback-success, 142 71% 45%)" },
  QUEUED: { label: "Antre", icon: "clock", tone: "var(--feedback-warning, 38 92% 50%)" },
  FAILED: { label: "Gagal", icon: "alert", tone: "var(--feedback-danger)" },
  EXPIRED: { label: "Kedaluwarsa", icon: "x", tone: "var(--content-tertiary)" },
};

const FILTERS: Array<{ key: "ALL" | WaStatus; label: string }> = [
  { key: "ALL", label: "Semua" },
  { key: "SENT", label: "Terkirim" },
  { key: "QUEUED", label: "Antre" },
  { key: "FAILED", label: "Gagal" },
  { key: "EXPIRED", label: "Kedaluwarsa" },
];

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: WaStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "2px 8px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        color: `hsl(${meta.tone})`,
        border: `1px solid hsl(${meta.tone} / 0.4)`,
      }}
    >
      <Icon name={meta.icon} size={12} /> {meta.label}
    </span>
  );
}

function MonitorSkeleton() {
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

export function WaMonitor() {
  const [statusFilter, setStatusFilter] = useState<"ALL" | WaStatus>("ALL");
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const { data, isLoading, isError, error } = useWaNotifications(
    statusFilter === "ALL" ? {} : { status: statusFilter },
  );
  const retryMut = useRetryWaNotification();
  const [retryingId, setRetryingId] = useState<string | null>(null);

  async function handleRetry(id: string) {
    setRetryingId(id);
    try {
      await retryMut.mutateAsync(id);
      toast({ title: "Notifikasi dikirim ulang" });
    } catch (e) {
      toast({
        title: e instanceof ApiClientError ? e.message : "Gagal mengirim ulang.",
      });
    } finally {
      setRetryingId(null);
    }
  }

  const counts = data?.counts;

  const shown = useMemo(() => {
    const items: WaNotificationDTO[] = data?.items ?? [];
    const needle = search.trim().toLowerCase();
    if (!needle) return items;
    return items.filter(
      (i) =>
        (i.phone?.toLowerCase().includes(needle) ?? false) ||
        (i.ticketKode?.toLowerCase().includes(needle) ?? false) ||
        (i.recipientNama?.toLowerCase().includes(needle) ?? false),
    );
  }, [data, search]);

  return (
    <div>
      <div className="mb-[22px]">
        <PageHeader
          title="Notifikasi WhatsApp"
          description="Pantau kiriman notifikasi tiket ke admin bidang via layanan reminder."
        />
      </div>

      {isLoading && <MonitorSkeleton />}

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

      {!isLoading && !isError && data && counts && (
        <div className={FADE_IN}>
          <div className="t-kpis">
            <KpiCard title="Total Kiriman" value={String(counts.total)} helper="Sepanjang waktu" />
            <KpiCard title="Terkirim" value={String(counts.SENT)} helper="Sampai ke WhatsApp" />
            <KpiCard title="Antre" value={String(counts.QUEUED)} helper="Menunggu worker" />
            <KpiCard title="Gagal" value={String(counts.FAILED)} helper="Perlu ditinjau" />
          </div>

          <div className="t-filterbar">
            <div className="t-priorow" style={{ flexWrap: "wrap" }}>
              {FILTERS.map((f) => {
                const count =
                  f.key === "ALL" ? counts.total : counts[f.key];
                return (
                  <button
                    key={f.key}
                    type="button"
                    aria-pressed={statusFilter === f.key}
                    className={`t-priochip${statusFilter === f.key ? " is-sel" : ""}`}
                    style={{ flex: "none" }}
                    onClick={() => setStatusFilter(f.key)}
                  >
                    {f.label}
                    <span className="t-chipcount">{count}</span>
                  </button>
                );
              })}
            </div>
            <div style={{ flex: 1, minWidth: 0 }} />
            <div className="t-search">
              <Icon name="search" size={14} className="t-search__ico" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nomor, kode tiket, nama…"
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
          </div>

          {shown.length === 0 ? (
            <div className="t-empty">
              <div className="t-empty__ico">
                <Icon name="inbox" size={24} />
              </div>
              <div className="t-empty__title">Belum ada kiriman.</div>
              <div className="t-empty__sub">
                Notifikasi WhatsApp tiket baru akan muncul di sini.
              </div>
            </div>
          ) : (
            <div className="t-feed">
              {shown.map((item) => (
                <article className="t-fcard" key={item.id}>
                  <div className="t-fcard__top">
                    <StatusBadge status={item.status} />
                    <span className="t-fcard__date">
                      <Icon name="calendar" size={12} />
                      {formatDateTime(item.createdAt)}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 13 }}>
                    <span>
                      <Icon name="message" size={12} />{" "}
                      {item.viaMenara ? "Nomor dari Menara" : (item.phone ?? "-")}
                    </span>
                    {item.recipientNama && (
                      <span>
                        <Icon name="user" size={12} /> {item.recipientNama}
                      </span>
                    )}
                    {item.ticketKode && (
                      <span>
                        <Icon name="ticket" size={12} /> {item.ticketKode}
                      </span>
                    )}
                    {item.sentAt && (
                      <span style={{ color: "hsl(var(--content-tertiary))" }}>
                        <Icon name="check" size={12} /> {formatDateTime(item.sentAt)}
                      </span>
                    )}
                  </div>
                  {item.lastError && (
                    <p
                      className="t-fcard__body"
                      style={{ color: "hsl(var(--feedback-danger))", fontSize: 12.5 }}
                    >
                      {item.lastError}
                    </p>
                  )}
                  {(item.status === "FAILED" || item.status === "EXPIRED") && (
                    <div style={{ marginTop: 8 }}>
                      <Button
                        variant="outline"
                        loading={retryingId === item.id}
                        disabled={retryMut.isPending}
                        onClick={() => handleRetry(item.id)}
                      >
                        Kirim ulang
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

/**
 * Daftar notifikasi di aplikasi ponsel. Ketuk untuk menandai dibaca dan, bila
 * terkait tiket, membuka detailnya.
 */

import { useRouter } from "next/navigation";

import { formatRelative } from "@/application/format";
import { Icon } from "@/presentation/components/icon";
import { Button } from "@/presentation/components/ui/button";
import { STAGGER_IN, staggerDelay } from "@/presentation/lib/motion-classes";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  type NotificationDTO,
} from "@/presentation/hooks/use-notifications";
import { mobileNotificationHref } from "@/presentation/lib/mobile";
import { PengaturanNotifikasi } from "@/presentation/components/mobile/pengaturan-notifikasi";
import { cn } from "@/presentation/lib/utils";

export function MobileNotifikasi() {
  const router = useRouter();
  const query = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const items = query.data?.items ?? [];
  const unread = query.data?.unreadCount ?? 0;

  async function buka(item: NotificationDTO) {
    if (!item.dibaca) {
      // Gagal menandai dibaca tidak boleh menghalangi pegawai membuka tiketnya.
      await markRead.mutateAsync(item.id).catch(() => undefined);
    }
    const href = mobileNotificationHref(item.ticketKode);
    if (href) router.push(href);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-content-primary">Notifikasi</h1>
        {unread > 0 ? (
          <Button variant="outline" size="sm" disabled={markAllRead.isPending} onClick={() => markAllRead.mutate()}>
            <Icon name="check" size={14} />
            Tandai semua dibaca
          </Button>
        ) : null}
      </div>

      <PengaturanNotifikasi />

      {query.isLoading ? (
        <p role="status" className="text-sm text-content-secondary">
          Memuat…
        </p>
      ) : query.isError ? (
        <div role="alert" className="flex items-center justify-between gap-2 text-sm text-content-secondary">
          <span>Gagal memuat. Periksa koneksi Anda.</span>
          <Button size="sm" variant="outline" onClick={() => query.refetch()}>
            Coba lagi
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-content-secondary">Belum ada notifikasi.</p>
      ) : (
        <ul className="m-0 flex list-none *:mt-0 flex-col gap-2 p-0">
          {items.map((item, index) => (
            <li key={item.id} className={STAGGER_IN} style={staggerDelay(index)}>
              <button
                type="button"
                onClick={() => void buka(item)}
                className={cn(
                  "flex w-full gap-3 rounded-xl border p-3 text-left transition-colors duration-fast ease-out",
                  item.dibaca
                    ? "border-border-subtle bg-surface-raised"
                    : "border-brand-primary/30 bg-brand-primary/5",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-1.5 size-2 shrink-0 rounded-full",
                    item.dibaca ? "bg-transparent" : "bg-brand-accent",
                  )}
                />
                <span className="flex flex-col gap-0.5">
                  {item.dibaca ? null : <span className="sr-only">Belum dibaca: </span>}
                  <span className="font-medium text-content-primary">{item.judul}</span>
                  <span className="text-sm text-content-secondary">{item.teks}</span>
                  <span className="text-xs text-content-secondary">{formatRelative(item.createdAt)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

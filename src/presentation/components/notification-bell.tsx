"use client";

import Link from "next/link";
import { useState } from "react";
import { NotificationPopover } from "@/presentation/components/ui/notification-popover";

import { formatRelative } from "@/application/format";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  type NotificationDTO,
} from "@/presentation/hooks/use-notifications";

function NotificationItem({
  item,
  onNavigate,
}: {
  item: NotificationDTO;
  onNavigate: () => void;
}) {
  const markRead = useMarkNotificationRead();
  const href = item.ticketKode ? `/tiket/${item.ticketKode}` : undefined;

  function handleClick() {
    if (!item.dibaca) markRead.mutate(item.id);
    onNavigate();
  }

  const className = [
    "block w-full border-b border-border-subtle px-4 py-3 text-left transition-colors duration-fast ease-out last:border-b-0",
    "hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
  ].join(" ");
  const style = item.dibaca
    ? undefined
    : { background: "hsl(var(--brand-primary, 214 89% 45%) / 0.06)" };

  const inner = (
    <>
      <div className="text-sm font-medium text-content-primary">{item.judul}</div>
      <div className="mt-0.5 text-xs text-content-secondary">{item.teks}</div>
      <div className="mt-1 text-[11px] text-content-tertiary">
        {formatRelative(item.createdAt)}
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className={className} style={style} onClick={handleClick}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" className={className} style={style} onClick={handleClick}>
      {inner}
    </button>
  );
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useNotifications();
  const markAllRead = useMarkAllNotificationsRead();

  const items = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  return (
    <NotificationPopover
      open={open}
      onOpenChange={setOpen}
      unreadCount={unreadCount}
      loading={isLoading}
      onMarkAllRead={() => markAllRead.mutate()}
      markAllDisabled={markAllRead.isPending}
      empty={
        <p className="px-4 py-8 text-center text-sm text-content-tertiary">
          Belum ada notifikasi
        </p>
      }
      className="ml-auto"
    >
      {items.map((item) => (
        <NotificationItem
          key={item.id}
          item={item}
          onNavigate={() => setOpen(false)}
        />
      ))}
    </NotificationPopover>
  );
}

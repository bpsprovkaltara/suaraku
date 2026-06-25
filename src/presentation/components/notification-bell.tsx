"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { formatRelative } from "@/application/format";
import { Icon } from "@/presentation/components/icon";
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

  const inner = (
    <>
      <div className="t-notif-item__judul">{item.judul}</div>
      <div className="t-notif-item__teks">{item.teks}</div>
      <div className="t-notif-item__waktu">{formatRelative(item.createdAt)}</div>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={`t-notif-item${item.dibaca ? "" : " is-unread"}`}
        onClick={handleClick}
      >
        {inner}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={`t-notif-item${item.dibaca ? "" : " is-unread"}`}
      onClick={handleClick}
    >
      {inner}
    </button>
  );
}

export function NotificationBell() {
  const notifRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useNotifications();
  const markAllRead = useMarkAllNotificationsRead();

  const items = data?.items ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  useEffect(() => {
    if (!open) return;
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [open]);

  return (
    <div
      ref={notifRef}
      style={{ position: "relative", marginLeft: "auto" }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="t-notif-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifikasi"
        aria-expanded={open}
      >
        <Icon name="bell" size={18} />
        {unreadCount > 0 && (
          <span className="t-notif-btn__badge" aria-hidden>
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="t-notif-drop">
          <div className="t-notif-drop__head">
            <span>Notifikasi</span>
            {unreadCount > 0 && (
              <button
                type="button"
                className="t-notif-drop__mark-all"
                disabled={markAllRead.isPending}
                onClick={() => markAllRead.mutate()}
              >
                Tandai semua dibaca
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="t-notif-drop__empty">Memuat…</div>
          ) : items.length === 0 ? (
            <div className="t-notif-drop__empty">Belum ada notifikasi</div>
          ) : (
            <div className="t-notif-drop__list">
              {items.map((item) => (
                <NotificationItem
                  key={item.id}
                  item={item}
                  onNavigate={() => setOpen(false)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

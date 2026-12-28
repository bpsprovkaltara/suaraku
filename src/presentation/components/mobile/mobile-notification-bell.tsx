"use client";

/** Lonceng di header aplikasi ponsel dengan jumlah notifikasi belum dibaca. */

import Link from "next/link";

import { Icon } from "@/presentation/components/icon";
import { useNotifications } from "@/presentation/hooks/use-notifications";
import { MOBILE_NOTIFIKASI_PATH } from "@/presentation/lib/mobile";

export function notificationBellLabel(unread: number): string {
  return unread > 0 ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi";
}

export function MobileNotificationBell() {
  const { data } = useNotifications();
  const unread = data?.unreadCount ?? 0;

  return (
    <Link
      href={MOBILE_NOTIFIKASI_PATH}
      aria-label={notificationBellLabel(unread)}
      className="relative inline-flex size-10 items-center justify-center rounded-full text-content-secondary transition-colors duration-fast ease-out hover:bg-surface-sunken hover:text-content-primary"
    >
      <Icon name="bell" size={20} />
      {unread > 0 ? (
        <span
          aria-hidden="true"
          className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-brand-accent px-1 text-center text-[11px] font-semibold leading-5 text-brand-accent-fg"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}

"use client";

/**
 * Kerangka aplikasi ponsel `/m`: header ringkas dengan lonceng, konten, dan
 * tab bawah (Beranda, Lapor). Sengaja tidak memuat AppShell dasbor (sidebar,
 * pencarian global) agar unduhan pertama di ponsel tetap kecil.
 */

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Icon, type IconName } from "@/presentation/components/icon";
import { cn } from "@/presentation/lib/utils";
import { isMobileTabActive, MOBILE_BASE_PATH, MOBILE_LAPOR_PATH } from "@/presentation/lib/mobile";
import { MobileNotificationBell } from "./mobile-notification-bell";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: MOBILE_BASE_PATH, label: "Beranda", icon: "home" },
  { href: MOBILE_LAPOR_PATH, label: "Lapor", icon: "camera" },
];

export function MobileShell({ children, webHref }: { children: React.ReactNode; webHref: string }) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-dvh flex-col bg-surface-canvas">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border-subtle bg-surface-raised/95 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur">
        <Link href={MOBILE_BASE_PATH} className="font-display text-lg font-semibold text-content-brand">
          Suaraku
        </Link>
        <div className="flex items-center gap-1">
          <a
            href={webHref}
            className="inline-flex min-h-10 items-center px-2 text-body-sm text-content-secondary transition-colors duration-fast ease-out hover:text-content-primary"
          >
            Versi web
          </a>
          <MobileNotificationBell />
        </div>
      </header>

      <main id="konten" className="flex-1 px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-4">
        {children}
      </main>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border-subtle bg-surface-raised pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="m-0 grid list-none *:mt-0 grid-cols-2 p-0">
          {TABS.map(({ href, label, icon }) => {
            const active = isMobileTabActive(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-[color,transform] duration-fast ease-out active:scale-[0.98]",
                    active ? "text-content-brand" : "text-content-secondary",
                  )}
                >
                  <Icon name={icon} size={20} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

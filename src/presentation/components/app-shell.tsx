"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";

import { Icon } from "@/presentation/components/icon";
import { isNavLink, type NavItem } from "@/application/rbac/nav";

type ShellUser = { nama: string; role: string; inisial: string };

export function AppShell({
  nav,
  user,
  children,
}: {
  nav: NavItem[];
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeHref =
    nav
      .filter(isNavLink)
      .map((n) => n.href)
      .filter((href) => pathname === href || pathname.startsWith(href + "/"))
      .sort((a, b) => b.length - a.length)[0] ?? null;

  const activeLabel =
    nav.find((n) => isNavLink(n) && n.href === activeHref) &&
    (nav.find((n) => isNavLink(n) && n.href === activeHref) as { label: string })
      .label;

  return (
    <div className="thub">
      <div
        className={`thub-scrim${mobileOpen ? " is-open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside className={`thub-side${mobileOpen ? " is-open" : ""}`}>
        <div className="thub-side__brand">
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 9,
              background: "hsl(var(--brand-accent))",
              color: "hsl(var(--navy-950))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: 15,
              flexShrink: 0,
            }}
          >
            S
          </span>
          <div>
            <div className="nm">Suaraku</div>
            <div className="sb">BPS Kaltara</div>
          </div>
        </div>

        <nav className="thub-side__nav">
          {nav.map((item, i) =>
            isNavLink(item) ? (
              <Link
                key={item.id}
                href={item.href}
                className={`thub-nav${item.href === activeHref ? " is-active" : ""}`}
                onClick={() => setMobileOpen(false)}
              >
                <span className="thub-nav__i">
                  <Icon name={item.icon} size={17} />
                </span>
                <span style={{ flex: 1 }}>{item.label}</span>
                {item.count != null && (
                  <span className="thub-nav__count">{item.count}</span>
                )}
              </Link>
            ) : (
              <div key={`sect-${i}`} className="thub-side__sect">
                {item.section}
              </div>
            ),
          )}
        </nav>

        <div className="thub-side__foot">
          <div className="thub-user">
            <span className="thub-user__av">{user.inisial}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="thub-user__nm">{user.nama}</div>
              <div className="thub-user__rl">{user.role}</div>
            </div>
            <button
              type="button"
              title="Keluar"
              onClick={() => signOut({ redirectTo: "/login" })}
              style={{
                background: "none",
                border: "none",
                color: "rgba(255,255,255,.4)",
                display: "flex",
                padding: 4,
              }}
            >
              <Icon name="logOut" size={15} />
            </button>
          </div>
        </div>
      </aside>

      <div className="thub-main">
        <header className="thub-top">
          <button
            type="button"
            className="thub-burger"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu"
          >
            <Icon name="inbox" size={20} />
          </button>
          <div className="thub-top__title">{activeLabel || "Suaraku"}</div>
        </header>
        <main className="thub-content">{children}</main>
      </div>
    </div>
  );
}

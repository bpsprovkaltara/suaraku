"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";

import { Icon } from "@/presentation/components/icon";
import { Breadcrumb } from "@/presentation/components/breadcrumb";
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
  const [notifOpen, setNotifOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    queueMicrotask(() => {
      if (localStorage.getItem("sidebar-collapsed") === "true") {
        setCollapsed(true);
      }
      setIsMounted(true);
    });
  }, []);

  function toggleCollapse() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("sidebar-collapsed", String(next));
  }

  // Close notification dropdown on outside click
  useEffect(() => {
    if (!notifOpen) return;
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [notifOpen]);

  const activeHref =
    nav
      .filter(isNavLink)
      .map((n) => n.href)
      .filter((href) => pathname === href || pathname.startsWith(href + "/"))
      .sort((a, b) => b.length - a.length)[0] ?? null;

  return (
    <div className={`thub${collapsed ? " thub--collapsed" : ""}`}>
      <div
        className={`thub-scrim${mobileOpen ? " is-open" : ""}`}
        onClick={() => setMobileOpen(false)}
      />

      <button
        type="button"
        className="thub-float-toggle"
        style={{
          left: collapsed ? "51px" : "239px",
          transition: isMounted
            ? "left var(--motion-duration-base, 200ms) var(--motion-ease-out, ease-out)"
            : "none",
        }}
        onClick={toggleCollapse}
        aria-label={collapsed ? "Buka sidebar" : "Tutup sidebar"}
      >
        <Icon name={collapsed ? "chevronRight" : "chevronLeft"} size={13} />
      </button>

      <aside className={`thub-side${mobileOpen ? " is-open" : ""}${collapsed ? " is-collapsed" : ""}`}>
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
          {!collapsed && (
            <div>
              <div className="nm">Suaraku</div>
              <div className="sb">BPS Kaltara</div>
            </div>
          )}
        </div>

        <nav className="thub-side__nav">
          {nav.map((item, i) =>
            isNavLink(item) ? (
              <Link
                key={item.id}
                href={item.href}
                className={`thub-nav${item.href === activeHref ? " is-active" : ""}`}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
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
          <Breadcrumb nav={nav} />
          <div ref={notifRef} style={{ position: "relative", marginLeft: "auto" }}>
            <button
              type="button"
              className="t-notif-btn"
              onClick={(e) => { e.stopPropagation(); setNotifOpen((v) => !v); }}
              aria-label="Notifikasi"
              aria-expanded={notifOpen}
            >
              <Icon name="bell" size={18} />
            </button>
            {notifOpen && (
              <div className="t-notif-drop">
                <div className="t-notif-drop__head">Notifikasi</div>
                <div className="t-notif-drop__empty">Belum ada notifikasi</div>
              </div>
            )}
          </div>
        </header>
        <main className="thub-content">{children}</main>
      </div>
    </div>
  );
}

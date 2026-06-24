"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut, useSession } from "next-auth/react";

import type { Role } from "@/generated/prisma/client";
import { roleHome } from "@/application/rbac/home";
import { ROLE_LABEL } from "@/application/rbac/nav";
import { Icon } from "@/presentation/components/icon";
import { Breadcrumb } from "@/presentation/components/breadcrumb";
import { isNavLink, type NavItem } from "@/application/rbac/nav";

type ShellUser = {
  nama: string;
  role: string;
  roles: Role[];
  activeRole: Role;
  inisial: string;
};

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
  const router = useRouter();
  const { update } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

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

  // Close user menu dropdown on outside click
  useEffect(() => {
    if (!userMenuOpen) return;
    function handleClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [userMenuOpen]);

  const activeHref =
    nav
      .filter(isNavLink)
      .map((n) => n.href)
      .filter((href) => pathname === href || pathname.startsWith(href + "/"))
      .sort((a, b) => b.length - a.length)[0] ?? null;

  async function handleSwitchRole(role: Role) {
    setUserMenuOpen(false);
    await update({ role });
    router.push(roleHome(role));
    router.refresh();
  }

  const hasMultipleRoles = user.roles.length > 1;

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
          {collapsed ? (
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
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/suaraku.svg"
              alt="Suaraku"
              style={{ height: 40, width: "auto", maxWidth: "100%" }}
            />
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
          <div ref={userMenuRef} style={{ position: "relative" }}>
            {/* User block — click opens the menu */}
            <button
              type="button"
              className="thub-user"
              style={{
                width: "100%",
                background: "none",
                border: "none",
                padding: 0,
                cursor: "pointer",
                textAlign: "left",
              }}
              onClick={(e) => {
                e.stopPropagation();
                setUserMenuOpen((v) => !v);
              }}
              aria-expanded={userMenuOpen}
              aria-label="Menu pengguna"
            >
              <span className="thub-user__av">{user.inisial}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="thub-user__nm">{user.nama}</div>
                <div className="thub-user__rl">{user.role}</div>
              </div>
              <Icon
                name={userMenuOpen ? "chevronUp" : "chevronDown"}
                size={13}
                style={{ color: "rgba(255,255,255,.4)", flexShrink: 0 }}
              />
            </button>

            {/* Dropdown menu */}
            {userMenuOpen && (
              <div
                style={{
                  position: "absolute",
                  bottom: "calc(100% + 6px)",
                  left: 0,
                  right: 0,
                  background: "hsl(var(--navy-900, 222 47% 11%))",
                  border: "1px solid rgba(255,255,255,.1)",
                  borderRadius: 8,
                  overflow: "hidden",
                  boxShadow: "0 4px 20px rgba(0,0,0,.4)",
                  zIndex: 100,
                }}
              >
                {/* Profile switcher — only when the user has more than one role */}
                {hasMultipleRoles && (
                  <>
                    <div
                      style={{
                        padding: "6px 12px 4px",
                        fontSize: 11,
                        fontWeight: 600,
                        color: "rgba(255,255,255,.35)",
                        textTransform: "uppercase",
                        letterSpacing: ".06em",
                      }}
                    >
                      Profil
                    </div>
                    {user.roles.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => { void handleSwitchRole(r); }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          width: "100%",
                          background: "none",
                          border: "none",
                          padding: "7px 12px",
                          fontSize: 13,
                          color: r === user.activeRole
                            ? "hsl(var(--brand-accent, 210 100% 66%))"
                            : "rgba(255,255,255,.75)",
                          cursor: r === user.activeRole ? "default" : "pointer",
                          textAlign: "left",
                        }}
                      >
                        <span style={{ width: 14, textAlign: "center" }}>
                          {r === user.activeRole ? "✓" : ""}
                        </span>
                        {ROLE_LABEL[r]}
                      </button>
                    ))}
                    <hr style={{ margin: "4px 0", border: "none", borderTop: "1px solid rgba(255,255,255,.08)" }} />
                  </>
                )}

                {/* Ganti Password */}
                <Link
                  href="/akun"
                  onClick={() => setUserMenuOpen(false)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "7px 12px",
                    fontSize: 13,
                    color: "rgba(255,255,255,.75)",
                    textDecoration: "none",
                  }}
                >
                  <Icon name="lock" size={13} />
                  Ganti Password
                </Link>

                {/* Keluar */}
                <button
                  type="button"
                  onClick={() => { void signOut({ redirectTo: "/login" }); }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    width: "100%",
                    background: "none",
                    border: "none",
                    padding: "7px 12px",
                    fontSize: 13,
                    color: "rgba(255,255,255,.75)",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <Icon name="logOut" size={13} />
                  Keluar
                </button>
              </div>
            )}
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

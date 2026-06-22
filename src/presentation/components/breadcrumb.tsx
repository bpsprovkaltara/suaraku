"use client";

import { usePathname } from "next/navigation";
import { isNavLink, type NavItem } from "@/application/rbac/nav";

interface BreadcrumbProps {
  nav: NavItem[];
}

function findNavHref(nav: NavItem[], href: string): string | null {
  return nav.find((item) => isNavLink(item) && item.href === href) ? href : null;
}

export function Breadcrumb({ nav }: BreadcrumbProps) {
  const pathname = usePathname();
  const isTicketDetailPath = /^\/tiket\/[^/]+$/.test(pathname);
  const isBuatPath = pathname === "/buat";

  // Find active NavLink (same algorithm as app-shell)
  const matchedHref =
    nav
      .filter(isNavLink)
      .map((n) => n.href)
      .filter((href) => pathname === href || pathname.startsWith(href + "/"))
      .sort((a, b) => b.length - a.length)[0] ?? null;
  const ticketParentHref = isTicketDetailPath
    ? findNavHref(nav, "/tiket-saya") ?? findNavHref(nav, "/kotak-masuk")
    : null;
  const buatParentHref = isBuatPath
    ? findNavHref(nav, "/tiket-saya")
    : null;
  const activeHref = matchedHref ?? ticketParentHref ?? buatParentHref;

  const activeLink = nav.find((n) => isNavLink(n) && n.href === activeHref);
  const activeLabel = activeLink && isNavLink(activeLink) ? activeLink.label : null;
  const detailLabel = isTicketDetailPath
    ? decodeURIComponent(pathname.split("/").at(-1) ?? "")
    : isBuatPath
    ? "Buat Tiket"
    : null;

  // Find the NavSection that precedes the active link
  let sectionLabel: string | null = null;
  if (activeHref) {
    for (let i = 0; i < nav.length; i++) {
      const item = nav[i];
      if (isNavLink(item) && item.href === activeHref) {
        // Walk backward to find nearest section
        for (let j = i - 1; j >= 0; j--) {
          const candidate = nav[j];
          if (!isNavLink(candidate)) {
            sectionLabel = candidate.section;
            break;
          }
        }
        break;
      }
    }
  }

  if (!activeLabel) {
    return (
      <span className="t-breadcrumb">
        <span className="t-breadcrumb__current">Suaraku</span>
      </span>
    );
  }

  return (
    <nav aria-label="Breadcrumb" className="t-breadcrumb">
      {sectionLabel && (
        <>
          <span className="t-breadcrumb__item">{sectionLabel}</span>
          <span className="t-breadcrumb__sep" aria-hidden="true">›</span>
        </>
      )}
      {detailLabel ? (
        <>
          <span className="t-breadcrumb__item">{activeLabel}</span>
          <span className="t-breadcrumb__sep" aria-hidden="true">›</span>
          <span className="t-breadcrumb__current">{detailLabel}</span>
        </>
      ) : (
        <span className="t-breadcrumb__current">{activeLabel}</span>
      )}
    </nav>
  );
}

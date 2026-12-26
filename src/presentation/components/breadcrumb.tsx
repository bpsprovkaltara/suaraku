"use client";

import {
  Breadcrumb as DesignSystemBreadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/presentation/components/ui/breadcrumb";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";

import { isNavLink, type NavItem } from "@/application/rbac/nav";
import { FADE_IN } from "@/presentation/lib/motion-classes";
import { useBreadcrumbDetail } from "@/presentation/providers/breadcrumb-detail-provider";

function findNavHref(nav: NavItem[], href: string): string | null {
  return nav.find((item) => isNavLink(item) && item.href === href) ? href : null;
}

type Crumb = { label: string; href: string | null };

export function Breadcrumb({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();
  const registeredDetail = useBreadcrumbDetail();
  const ticketDetail = /^\/tiket\/[^/]+$/.test(pathname);
  const createTicket = pathname === "/buat";
  const forumDetail = /^\/forum\/[^/]+$/.test(pathname) && pathname !== "/forum/buat";
  const forumCreate = pathname === "/forum/buat";
  const votingDetail = /^\/voting\/[^/]+$/.test(pathname);
  const matchedHref = nav
    .filter(isNavLink)
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((left, right) => right.length - left.length)[0];
  const activeHref = matchedHref
    ?? (ticketDetail ? findNavHref(nav, "/tiket-saya") ?? findNavHref(nav, "/kotak-masuk") : null)
    ?? (createTicket ? findNavHref(nav, "/tiket-saya") : null);
  const activeIndex = nav.findIndex((item) => isNavLink(item) && item.href === activeHref);
  const activeItem = nav[activeIndex];
  const activeLabel = activeItem && isNavLink(activeItem) ? activeItem.label : "Suaraku";
  const section = activeIndex < 0
    ? null
    : nav.slice(0, activeIndex).reverse().find((item) => !isNavLink(item));
  const detailLabel = ticketDetail
    ? decodeURIComponent(pathname.split("/").at(-1) ?? "")
    : createTicket
      ? "Buat Tiket"
      : forumDetail
        ? decodeURIComponent(pathname.split("/").at(-1) ?? "")
        : forumCreate
          ? "Buat Aspirasi"
          : votingDetail && registeredDetail?.pathname === pathname
            ? registeredDetail.label
            : null;

  const crumbs: Crumb[] = [
    section && !isNavLink(section) ? { label: section.section, href: null } : null,
    { label: activeLabel, href: activeHref },
    detailLabel ? { label: detailLabel, href: null } : null,
  ].filter((c): c is Crumb => c !== null);

  return (
    <DesignSystemBreadcrumb className="min-w-0 overflow-hidden whitespace-nowrap">
      <BreadcrumbList className="m-0 min-w-0 list-none flex-nowrap gap-1 overflow-hidden p-0 text-xs sm:gap-1.5">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          // Crumb terakhir di-mount ulang saat labelnya berganti (key), lalu memudar masuk.
          const className = isLast
            ? `max-w-[160px] truncate text-xs font-semibold text-foreground md:max-w-[280px] ${FADE_IN}`
            : "max-w-[120px] truncate text-xs font-medium text-content-secondary md:max-w-[200px]";
          return (
            <Fragment key={`${crumb.label}-${index}`}>
              {index > 0 && <BreadcrumbSeparator className="shrink-0 [&>svg]:size-3" />}
              <BreadcrumbItem className={isLast ? "shrink-0" : "min-w-0"}>
                {!isLast && crumb.href ? (
                  <BreadcrumbLink asChild className={className}>
                    <Link href={crumb.href}>{crumb.label}</Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className={className}>{crumb.label}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </DesignSystemBreadcrumb>
  );
}

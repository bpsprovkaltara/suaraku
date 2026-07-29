"use client";

import {
  Breadcrumb as DesignSystemBreadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@bpsprovkaltara/design-system";
import { usePathname } from "next/navigation";
import { Fragment } from "react";

import { isNavLink, type NavItem } from "@/application/rbac/nav";

function findNavHref(nav: NavItem[], href: string): string | null {
  return nav.find((item) => isNavLink(item) && item.href === href) ? href : null;
}

export function Breadcrumb({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();
  const ticketDetail = /^\/tiket\/[^/]+$/.test(pathname);
  const createTicket = pathname === "/buat";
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
    : createTicket ? "Buat Tiket" : null;

  const labels = [section && !isNavLink(section) ? section.section : null, activeLabel, detailLabel]
    .filter((label): label is string => Boolean(label));

  return (
    <DesignSystemBreadcrumb className="min-w-0 overflow-hidden whitespace-nowrap">
      <BreadcrumbList className="m-0 min-w-0 list-none flex-nowrap gap-1 overflow-hidden p-0 text-xs sm:gap-1.5">
        {labels.map((label, index) => (
          <Fragment key={`${label}-${index}`}>
            {index > 0 && <BreadcrumbSeparator className="shrink-0 [&>svg]:size-3" />}
            <BreadcrumbItem className={index === labels.length - 1 ? "shrink-0" : "min-w-0"}>
              <BreadcrumbPage
                className={
                  index === labels.length - 1
                    ? "max-w-[160px] truncate text-xs font-semibold text-foreground md:max-w-[280px]"
                    : "max-w-[120px] truncate text-xs font-medium text-content-secondary md:max-w-[200px]"
                }
              >
                {label}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </DesignSystemBreadcrumb>
  );
}

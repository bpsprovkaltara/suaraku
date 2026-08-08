"use client";

import { useMemo, type ReactNode } from "react";

import type { Role } from "@/core/entities/enums";
import { isNavLink, type NavItem } from "@/application/rbac/nav";
import { useTicketBadges } from "@/presentation/hooks/use-tickets";
import { AppShell } from "./app-shell";

type ShellUser = {
  nama: string;
  role: string;
  roles: Role[];
  activeRole: Role;
  inisial: string;
  foto: string | null;
};

export function AppShellWithBadges({
  nav,
  user,
  children,
}: {
  nav: NavItem[];
  user: ShellUser;
  children: ReactNode;
}) {
  const { data: badges } = useTicketBadges();
  const navWithBadges = useMemo(
    () =>
      nav.map((item) => {
        if (!isNavLink(item)) return item;
        if (item.id === "tiket-saya") return { ...item, count: badges?.myActive ?? undefined };
        if (item.id === "kotak-masuk") return { ...item, count: badges?.inboxOpen ?? undefined };
        return item;
      }),
    [badges, nav],
  );

  return (
    <AppShell nav={navWithBadges} user={user}>
      {children}
    </AppShell>
  );
}

import "@/presentation/styles/chrome.css";

import type { Role } from "@/core/entities/enums";
import { requireUser } from "@/application/auth/session";
import { navFor, ROLE_LABEL, type NavItem } from "@/application/rbac/nav";
import { AppShellWithBadges } from "@/presentation/components/app-shell-with-badges";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  const nav: NavItem[] = navFor(user.role, user.bidangId ?? null);

  return (
    <AppShellWithBadges
      nav={nav}
      user={{
        nama: user.name ?? "Pengguna",
        role: ROLE_LABEL[user.role],
        roles: (user.roles ?? []) as Role[],
        activeRole: user.role as Role,
        inisial: user.inisial ?? "?",
        foto: user.foto ?? null,
      }}
    >
      {children}
    </AppShellWithBadges>
  );
}

import "@/presentation/styles/chrome.css";

import { requireUser } from "@/application/auth/session";
import { isNavLink, NAV_BY_ROLE, ROLE_LABEL, type NavItem } from "@/application/rbac/nav";
import { AppShellWithBadges } from "@/presentation/components/app-shell-with-badges";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  const nav: NavItem[] = NAV_BY_ROLE[user.role].map((item) => {
    if (!isNavLink(item)) return item;
    return item;
  });

  return (
    <AppShellWithBadges
      nav={nav}
      user={{
        nama: user.name ?? "Pengguna",
        role: ROLE_LABEL[user.role],
        inisial: user.inisial ?? "?",
      }}
    >
      {children}
    </AppShellWithBadges>
  );
}

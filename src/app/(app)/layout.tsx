import "@/presentation/styles/chrome.css";

import { requireUser } from "@/application/auth/session";
import { isNavLink, NAV_BY_ROLE, ROLE_LABEL, type NavItem } from "@/application/rbac/nav";
import { countInboxOpen, countMyActive } from "@/application/tickets/queries";
import { AppShell } from "@/presentation/components/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  // Live badge counts: pegawai → own active tickets; handlers → open inbox
  // (ADMIN scoped to their bidang, super/pimpinan across all).
  const myActive =
    user.role === "PEGAWAI" ? await countMyActive(user.id) : undefined;
  const inboxOpen =
    user.role === "PEGAWAI"
      ? undefined
      : await countInboxOpen(user.role === "ADMIN" ? user.bidangId : null);

  const nav: NavItem[] = NAV_BY_ROLE[user.role].map((item) => {
    if (!isNavLink(item)) return item;
    if (item.id === "tiket-saya") return { ...item, count: myActive };
    if (item.id === "kotak-masuk") return { ...item, count: inboxOpen };
    return item;
  });

  return (
    <AppShell
      nav={nav}
      user={{
        nama: user.name ?? "Pengguna",
        role: ROLE_LABEL[user.role],
        inisial: user.inisial ?? "?",
      }}
    >
      {children}
    </AppShell>
  );
}

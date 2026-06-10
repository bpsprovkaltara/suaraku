import "@/presentation/styles/chrome.css";

import { requireUser } from "@/application/auth/session";
import { NAV_BY_ROLE, ROLE_LABEL } from "@/application/rbac/nav";
import { AppShell } from "@/presentation/components/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();

  return (
    <AppShell
      nav={NAV_BY_ROLE[user.role]}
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

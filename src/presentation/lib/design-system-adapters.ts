import type { AppSidebarNavGroup } from "@/presentation/components/ui/app-sidebar";

import { PRIORITY_CONFIG, STATUS_CONFIG } from "@/application/tickets/status";
import { isNavLink, type NavItem } from "@/application/rbac/nav";
import { Role, type Priority, type TicketStatus } from "@/core/entities/enums";

const ROLE_BADGES: Record<Role, { label: string; tone: string }> = {
  [Role.PEGAWAI]: { label: "Pegawai", tone: "220 9% 46%" },
  [Role.ADMIN]: { label: "Admin", tone: "214 89% 45%" },
  [Role.SUPERADMIN]: { label: "Super Admin", tone: "262 72% 52%" },
  [Role.PIMPINAN]: { label: "Pimpinan", tone: "38 92% 46%" },
};

export function navGroups(nav: NavItem[]): AppSidebarNavGroup[] {
  return nav.reduce<AppSidebarNavGroup[]>((groups, item) => {
    if (!isNavLink(item)) return [...groups, { title: item.section, items: [] }];

    const navItem = {
      id: item.id,
      label: item.label,
      href: item.href,
      badge: item.count,
    };
    if (groups.length === 0) return [{ items: [navItem] }];

    const last = groups.at(-1)!;
    return [...groups.slice(0, -1), { ...last, items: [...last.items, navItem] }];
  }, []);
}

export function activeNavId(groups: AppSidebarNavGroup[], pathname: string): string | undefined {
  return groups
    .flatMap((group) => group.items)
    .filter((item) => item.href && (pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((left, right) => (right.href?.length ?? 0) - (left.href?.length ?? 0))[0]?.id;
}

export function shouldShowTablePagination({
  total,
  pageSize,
  loading,
  error,
}: {
  total: number;
  pageSize: number;
  loading: boolean;
  error: boolean;
}) {
  return total > pageSize && !loading && !error;
}

export function safePage(page: number, total: number, pageSize: number): number {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return Math.min(Math.max(1, page), totalPages);
}

export function statusBadge(status: TicketStatus) {
  const { label, hsl: tone } = STATUS_CONFIG[status];
  return { label, tone };
}

export function priorityBadge(priority: Priority) {
  const { label, hsl: tone } = PRIORITY_CONFIG[priority];
  return { label, tone };
}

export function roleBadge(role: Role) {
  return ROLE_BADGES[role];
}

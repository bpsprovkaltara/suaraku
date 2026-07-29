"use client";

import {
  AppShell as DesignSystemAppShell,
  Avatar as DesignSystemAvatar,
  AvatarFallback,
  Badge,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  type AppSidebarNavItem,
} from "@bpsprovkaltara/design-system";
import Image from "next/image";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useEffect, useMemo, useState } from "react";

import { roleHome } from "@/application/rbac/home";
import { isNavLink, ROLE_LABEL, type NavItem } from "@/application/rbac/nav";
import type { Role } from "@/core/entities/enums";
import { Breadcrumb } from "@/presentation/components/breadcrumb";
import { Icon, type IconName } from "@/presentation/components/icon";
import { NotificationBell } from "@/presentation/components/notification-bell";
import { activeNavId, navGroups } from "@/presentation/lib/design-system-adapters";

type ShellUser = {
  nama: string;
  role: string;
  roles: Role[];
  activeRole: Role;
  inisial: string;
};

function UserMenu({ user, compact = false }: { user: ShellUser; compact?: boolean }) {
  const router = useRouter();
  const { update } = useSession();

  async function switchRole(role: Role) {
    await update({ role });
    router.push(roleHome(role));
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex w-full min-w-0 items-center gap-2 rounded-md p-2 text-left text-sidebar-foreground hover:bg-sidebar-accent"
          aria-label="Menu pengguna"
        >
          <DesignSystemAvatar className="size-8 shrink-0">
            <AvatarFallback>{user.inisial}</AvatarFallback>
          </DesignSystemAvatar>
          {!compact && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{user.nama}</span>
              <span className="block truncate text-xs opacity-70">{user.role}</span>
            </span>
          )}
          {!compact && <Icon name="chevronUp" size={13} aria-hidden="true" />}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        {user.roles.length > 1 && (
          <>
            <DropdownMenuLabel>Profil</DropdownMenuLabel>
            {user.roles.map((role) => (
              <DropdownMenuItem
                key={role}
                disabled={role === user.activeRole}
                onSelect={() => void switchRole(role)}
              >
                <span className="w-4">{role === user.activeRole ? "✓" : ""}</span>
                {ROLE_LABEL[role]}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem asChild>
          <Link href="/akun"><Icon name="lock" size={13} /> Ganti Password</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void signOut({ redirectTo: "/login" })}>
          <Icon name="logOut" size={13} /> Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell({ nav, user, children }: { nav: NavItem[]; user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    startTransition(() => setCollapsed(localStorage.getItem("sidebar-collapsed") === "true"));
  }, []);

  const groups = useMemo(() => {
    const base = navGroups(nav);
    const links = new Map(nav.filter(isNavLink).map((item) => [item.id, item]));
    return base.map((group) => ({
      ...group,
      items: group.items.map((item) => {
        const source = links.get(item.id);
        return {
          ...item,
          icon: source ? <Icon name={source.icon as IconName} size={17} /> : undefined,
          badge: source?.count != null ? <Badge variant="secondary">{source.count}</Badge> : undefined,
        };
      }),
    }));
  }, [nav]);

  function updateCollapsed(next: boolean) {
    setCollapsed(next);
    localStorage.setItem("sidebar-collapsed", String(next));
  }

  function renderLink(item: AppSidebarNavItem, content: React.ReactNode) {
    return <Link href={item.href ?? "#"}>{content}</Link>;
  }

  return (
    <DesignSystemAppShell
      groups={groups}
      activeId={activeNavId(groups, pathname)}
      collapsed={collapsed}
      onCollapsedChange={updateCollapsed}
      renderLink={renderLink}
      logo={(
        <Image
          src="/suaraku.svg"
          alt="Suaraku"
          width={83}
          height={40}
          className="h-10 w-auto max-w-full object-contain"
          priority
        />
      )}
      collapsedLogo={(
        <Image
          src="/favicon.svg"
          alt="Suaraku"
          width={34}
          height={34}
          className="size-[34px] object-contain"
          priority
        />
      )}
      sidebarFooter={<UserMenu user={user} compact={collapsed} />}
      mobileSidebarFooter={<UserMenu user={user} />}
      desktopBreakpoint="md"
      topbarStart={<Breadcrumb nav={nav} />}
      topbarEnd={<NotificationBell />}
      mainClassName="overflow-x-hidden p-4 sm:p-6 lg:p-8"
    >
      <div className="mx-auto w-full max-w-[1180px]">{children}</div>
    </DesignSystemAppShell>
  );
}

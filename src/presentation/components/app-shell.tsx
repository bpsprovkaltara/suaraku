"use client";

import { AppShell as DesignSystemAppShell } from "@/presentation/components/ui/app-shell";
import {
	Avatar as DesignSystemAvatar,
	AvatarFallback,
	AvatarImage,
} from "@/presentation/components/ui/avatar";
import { Badge } from "@/presentation/components/ui/badge";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/presentation/components/ui/dropdown-menu";
import { usePersistedCollapsed } from "@/presentation/hooks/use-persisted-collapsed";
import { type AppSidebarNavItem } from "@/presentation/components/ui/app-sidebar";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useMemo } from "react";

import { roleHome } from "@/application/rbac/home";
import { isNavLink, ROLE_LABEL, type NavItem } from "@/application/rbac/nav";
import type { Role } from "@/core/entities/enums";
import { Breadcrumb } from "@/presentation/components/breadcrumb";
import { Icon, type IconName } from "@/presentation/components/icon";
import { NavigationProgress } from "@/presentation/components/navigation-progress";
import { NotificationBell } from "@/presentation/components/notification-bell";
import { TopbarSearch } from "@/presentation/components/topbar-search";
import {
	activeNavId,
	navGroups,
} from "@/presentation/lib/design-system-adapters";

type ShellUser = {
	nama: string;
	role: string;
	roles: Role[];
	activeRole: Role;
	inisial: string;
	foto: string | null;
};

function UserMenu({
	user,
	compact = false,
}: {
	user: ShellUser;
	compact?: boolean;
}) {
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
					className="flex w-full min-w-0 items-center gap-2 rounded-md p-2 text-left text-sidebar-foreground transition-[color,background-color,transform] duration-fast ease-out hover:bg-sidebar-accent motion-safe:active:scale-[0.98]"
					// Mode lengkap: nama dan peran yang tampil menjadi nama aksesibel (WCAG 2.5.3).
					aria-label={compact ? "Menu pengguna" : undefined}
				>
					<DesignSystemAvatar className="size-8 shrink-0">
						{user.foto && <AvatarImage src={user.foto} alt="" />}
						<AvatarFallback>{user.inisial}</AvatarFallback>
					</DesignSystemAvatar>
					{!compact && (
						<span className="min-w-0 flex-1">
							<span className="block truncate text-sm font-medium">
								{user.nama}
							</span>
							<span className="block truncate text-xs opacity-70">
								{user.role}
							</span>
						</span>
					)}
					{!compact && <Icon name="chevronUp" size={13} aria-hidden="true" />}
				</button>
			</DropdownMenuTrigger>
			<DropdownMenuContent side="top" align="center" className="w-56">
				{user.roles.length > 1 && (
					<>
						<DropdownMenuLabel>Profil</DropdownMenuLabel>
						{user.roles.map((role) => (
							<DropdownMenuItem
								key={role}
								disabled={role === user.activeRole}
								onSelect={() => void switchRole(role)}
							>
								<span className="w-4">
									{role === user.activeRole ? "✓" : ""}
								</span>
								{ROLE_LABEL[role]}
							</DropdownMenuItem>
						))}
						<DropdownMenuSeparator />
					</>
				)}
				<DropdownMenuItem asChild>
					<Link href="/akun">
						<Icon name="lock" size={13} /> Ganti Password
					</Link>
				</DropdownMenuItem>
				<DropdownMenuItem
					// eslint-disable-next-line @next/next/no-location-assign-relative-destination -- route handler yang berlanjut ke Accounts, bukan halaman Next.js
					onSelect={() => window.location.assign("/auth/sso/logout")}
				>
					<Icon name="logOut" size={13} /> Keluar
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

export function AppShell({
	nav,
	user,
	children,
}: {
	nav: NavItem[];
	user: ShellUser;
	children: React.ReactNode;
}) {
	const pathname = usePathname();
	const [collapsed, setCollapsed] = usePersistedCollapsed("sidebar-collapsed");

	const groups = useMemo(() => {
		const base = navGroups(nav);
		const links = new Map(nav.filter(isNavLink).map((item) => [item.id, item]));
		return base.map((group) => ({
			...group,
			items: group.items.map((item) => {
				const source = links.get(item.id);
				return {
					...item,
					icon: source ? (
						<Icon name={source.icon as IconName} size={17} />
					) : undefined,
					badge:
						source?.count != null ? (
							<Badge variant="secondary">{source.count}</Badge>
						) : undefined,
				};
			}),
		}));
	}, [nav]);

	function renderLink(item: AppSidebarNavItem, content: React.ReactNode) {
		return <Link href={item.href ?? "#"}>{content}</Link>;
	}

	return (
		<>
			<Suspense fallback={null}>
				<NavigationProgress />
			</Suspense>
			<DesignSystemAppShell
				groups={groups}
				activeId={activeNavId(groups, pathname)}
				collapsed={collapsed}
				onCollapsedChange={setCollapsed}
				renderLink={renderLink}
				logo={
					<Image
						src="/suaraku.svg"
						alt="Suaraku"
						width={83}
						height={40}
						className="h-10 w-auto max-w-full object-contain"
						priority
					/>
				}
				collapsedLogo={
					<Image
						src="/favicon.svg"
						alt="Suaraku"
						width={34}
						height={34}
						className="size-[34px] object-contain"
						priority
					/>
				}
				sidebarFooter={<UserMenu user={user} compact={collapsed} />}
				mobileSidebarFooter={<UserMenu user={user} />}
				desktopBreakpoint="md"
				topbarStart={<TopbarSearch />}
				topbarEnd={<NotificationBell />}
				mainClassName="overflow-x-hidden p-4 sm:p-6 lg:p-8"
			>
				<div className="mx-auto w-full max-w-[1180px]">
					<div className="mb-3">
						<Breadcrumb nav={nav} />
					</div>
					{children}
				</div>
			</DesignSystemAppShell>
		</>
	);
}

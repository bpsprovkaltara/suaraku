"use client";

import { AppShell as DesignSystemAppShell } from "@/presentation/components/ui/app-shell";
import { Badge } from "@/presentation/components/ui/badge";
import { DropdownMenuItem } from "@/presentation/components/ui/dropdown-menu";
import { SidebarAccount } from "@/presentation/components/ui/sidebar-account";
import { usePersistedCollapsed } from "@/presentation/hooks/use-persisted-collapsed";
import { type AppSidebarNavItem } from "@/presentation/components/ui/app-sidebar";
import { useQueryClient } from "@tanstack/react-query";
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
	collapsed = false,
}: {
	user: ShellUser;
	collapsed?: boolean;
}) {
	const router = useRouter();
	const { update } = useSession();
	const queryClient = useQueryClient();

	async function switchRole(role: string) {
		const session = await update({ role });
		// `update` tidak melempar galat: sesi yang tidak berubah berarti peran gagal diganti.
		if (session?.user?.role !== role) throw new Error("Peran gagal diganti.");
		// Angka dan daftar milik peran lama tidak boleh tampil di halaman peran baru.
		void queryClient.resetQueries();
		router.push(roleHome(role as Role));
		router.refresh();
	}

	return (
		<SidebarAccount
			name={user.nama}
			initials={user.inisial}
			avatarSrc={user.foto ?? undefined}
			roleLabel={user.role}
			roles={user.roles.map((role) => ({ value: role, label: ROLE_LABEL[role] }))}
			activeRole={user.activeRole}
			onRoleChange={switchRole}
			menuItems={
				<DropdownMenuItem asChild>
					<Link href="/akun">
						<Icon name="lock" size={16} aria-hidden="true" /> Ganti Password
					</Link>
				</DropdownMenuItem>
			}
			signOutHref="/auth/sso/logout"
			collapsed={collapsed}
		/>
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
				sidebarFooter={<UserMenu user={user} collapsed={collapsed} />}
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

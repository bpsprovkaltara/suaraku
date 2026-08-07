import { describe, expect, it } from "vitest";

import { NAV_BY_ROLE } from "@/application/rbac/nav";
import {
	activeNavId,
	navGroups,
	priorityBadge,
	roleBadge,
	shouldShowTablePagination,
	statusBadge,
} from "@/presentation/lib/design-system-adapters";
import { Priority, Role, TicketStatus } from "@/core/entities/enums";

describe("design-system adapters", () => {
	it("membentuk grup dari section NAV_BY_ROLE", () => {
		const groups = navGroups(NAV_BY_ROLE[Role.SUPERADMIN]);
		expect(groups.map((group) => group.title)).toEqual([
			"Operasional",
			"Manajemen",
			"Konten",
			"Integrasi",
		]);
		expect(groups[0]?.items.map((item) => item.id)).toEqual([
			"kotak-masuk",
			"forum",
			"analitik",
			"laporan",
		]);
	});

	it("memilih active nav dengan prefix terpanjang", () => {
		const groups = navGroups([
			{ section: "Tes" },
			{ id: "tiket", label: "Tiket", icon: "ticket", href: "/tiket" },
			{ id: "detail", label: "Detail", icon: "ticket", href: "/tiket/detail" },
		]);
		expect(activeNavId(groups, "/tiket/detail/ABC")).toBe("detail");
		expect(activeNavId(groups, "/tidak-ada")).toBeUndefined();
	});

	it("membentuk grup tanpa judul bila nav dimulai langsung dengan link", () => {
		const groups = navGroups([
			{ id: "forum", label: "Forum", icon: "messageCircle", href: "/forum" },
		]);
		expect(groups).toEqual([
			{ items: [{ id: "forum", label: "Forum", href: "/forum" }] },
		]);
	});

	it("mempertahankan badge count nol", () => {
		const groups = navGroups([
			{ section: "Tes" },
			{ id: "inbox", label: "Inbox", icon: "inbox", href: "/inbox", count: 0 },
		]);
		expect(groups[0]?.items[0]?.badge).toBe(0);
	});

	it("menyembunyikan pagination tabel saat hasil kosong", () => {
		expect(
			shouldShowTablePagination({ total: 0, loading: false, error: false }),
		).toBe(false);
		expect(
			shouldShowTablePagination({ total: 1, loading: false, error: false }),
		).toBe(true);
		expect(
			shouldShowTablePagination({ total: 1, loading: true, error: false }),
		).toBe(false);
		expect(
			shouldShowTablePagination({ total: 1, loading: false, error: true }),
		).toBe(false);
	});

	it("memetakan status dan prioritas ke label serta bare HSL", () => {
		expect(statusBadge(TicketStatus.DIPROSES)).toEqual({
			label: "Diproses",
			tone: "214 89% 45%",
		});
		expect(priorityBadge(Priority.KRITIS)).toEqual({
			label: "Kritis",
			tone: "0 72% 51%",
		});
		expect(roleBadge(Role.SUPERADMIN)).toEqual({
			label: "Super Admin",
			tone: "262 72% 52%",
		});
	});
});

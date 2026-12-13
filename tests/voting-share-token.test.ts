import { describe, expect, it, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";
import { renderToStaticMarkup } from "react-dom/server";

import { NotFoundError } from "@/core/errors";
import type { IVotingRepository } from "@/core/repositories/IVotingRepository";
import { ResolveShareToken } from "@/core/use-cases/voting/ResolveShareToken";
import { generateShareToken } from "@/infrastructure/database/share-token";
import { err, isErr, isOk, ok } from "@/shared-kernel/result";

// ── generator ─────────────────────────────────────────────────────────────

describe("generateShareToken", () => {
	it("panjang & alfabet default (tanpa karakter ambigu)", () => {
		const t = generateShareToken();
		expect(t).toHaveLength(10);
		expect(t).toMatch(/^[abcdefghijkmnpqrstuvwxyz23456789]+$/);
	});

	it("panjang kustom dihormati", () => {
		expect(generateShareToken(16)).toHaveLength(16);
	});

	it("nyaris semua unik untuk banyak percobaan", () => {
		const seen = new Set<string>();
		for (let i = 0; i < 5000; i++) seen.add(generateShareToken());
		// 32^10 ruang sangat luas; 5000 sampel seharusnya nyaris tanpa tabrakan.
		expect(seen.size).toBeGreaterThan(4900);
	});
});

// ── use case ──────────────────────────────────────────────────────────────

describe("ResolveShareToken", () => {
	it("token dikenal → summary voting", async () => {
		const sampleSummary = {
			id: "v-9",
			judul: "Pegawai Teladan",
			deskripsi: "Pilih pegawai teladan",
			mulaiPada: new Date("2026-08-01T00:00:00Z"),
			berakhirPada: new Date("2026-08-31T00:00:00Z"),
			jumlahKategori: 2,
		};
		const repo = {
			findByShareToken: vi.fn(async () => sampleSummary),
		} as unknown as IVotingRepository;
		const res = await new ResolveShareToken(repo).execute("tok123");
		expect(isOk(res)).toBe(true);
		assertOk(res);
		expect(res.value).toEqual(sampleSummary);
		expect(repo.findByShareToken).toHaveBeenCalledWith("tok123");
	});

	it("token tak dikenal → NotFound", async () => {
		const repo = {
			findByShareToken: vi.fn(async () => null),
		} as unknown as IVotingRepository;
		const res = await new ResolveShareToken(repo).execute("nope");
		expect(isErr(res)).toBe(true);
		assertErr(res);
		expect(res.error).toBeInstanceOf(NotFoundError);
	});

	it("token kosong/spasi → NotFound tanpa query DB", async () => {
		const findByShareToken = vi.fn();
		const repo = { findByShareToken } as unknown as IVotingRepository;
		const res = await new ResolveShareToken(repo).execute("   ");
		expect(isErr(res)).toBe(true);
		assertErr(res);
		expect(res.error).toBeInstanceOf(NotFoundError);
		expect(findByShareToken).not.toHaveBeenCalled();
	});
});

// ── page metadata & render ──────────────────────────────────────────────────

const routeMocks = hoisted(() => ({
	auth: vi.fn(),
	resolve: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({ auth: routeMocks.auth }));
vi.mock("@/application/composition/voting", () => ({
	resolveResolveShareTokenUseCase: () => ({ execute: routeMocks.resolve }),
}));

import ShareVotingPage, { generateMetadata } from "@/app/v/s/[token]/page";
import { assertErr, assertOk } from "./helpers/assert-result";

function ctx(token: string) {
	return { params: Promise.resolve({ token }) };
}

describe("ShareVotingPage /v/s/[token]", () => {
	it("generateMetadata menghasilkan title dan openGraph data", async () => {
		routeMocks.resolve.mockResolvedValueOnce(
			ok({
				id: "v-9",
				judul: "Penghargaan Pegawai",
				deskripsi: "Ayo pilih sekarang",
				mulaiPada: new Date(),
				berakhirPada: new Date(),
				jumlahKategori: 3,
			}),
		);

		const meta = await generateMetadata(ctx("tok123"));
		expect(meta.title).toBe("Penghargaan Pegawai — Voting Pegawai");
		expect(meta.description).toBe("Ayo pilih sekarang");
		expect(meta.openGraph?.title).toBe("Penghargaan Pegawai — Voting Pegawai");
		expect(meta.openGraph?.siteName).toBe("Suaraku BPS Provinsi Kalimantan Utara");
	});

	it("generateMetadata saat token tak dikenal mengembalikan title fallback", async () => {
		routeMocks.resolve.mockResolvedValueOnce(
			err(new NotFoundError("Link voting tidak ditemukan.")),
		);

		const meta = await generateMetadata(ctx("nope"));
		expect(meta.title).toBe("Voting Tidak Ditemukan");
	});

	it("halaman share tidak merender meta refresh agar preview OG tetap utuh", async () => {
		routeMocks.resolve.mockResolvedValueOnce(
			ok({
				id: "v-9",
				judul: "Penghargaan Pegawai",
				deskripsi: "Ayo pilih sekarang",
				mulaiPada: new Date(),
				berakhirPada: new Date(),
				jumlahKategori: 3,
			}),
		);

		const jsx = await ShareVotingPage(ctx("tok123"));
		const html = renderToStaticMarkup(jsx);
		expect(html).not.toContain("http-equiv");
		expect(html).toContain("Penghargaan Pegawai");
	});
});

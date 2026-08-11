import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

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
	it("token dikenal → id voting", async () => {
		const repo = {
			findByShareToken: vi.fn(async () => ({ id: "v-9" })),
		} as unknown as IVotingRepository;
		const res = await new ResolveShareToken(repo).execute("tok123");
		expect(isOk(res)).toBe(true);
		if (isOk(res)) expect(res.value).toEqual({ id: "v-9" });
		expect(repo.findByShareToken).toHaveBeenCalledWith("tok123");
	});

	it("token tak dikenal → NotFound", async () => {
		const repo = {
			findByShareToken: vi.fn(async () => null),
		} as unknown as IVotingRepository;
		const res = await new ResolveShareToken(repo).execute("nope");
		expect(isErr(res)).toBe(true);
		if (isErr(res)) expect(res.error).toBeInstanceOf(NotFoundError);
	});

	it("token kosong/spasi → NotFound tanpa query DB", async () => {
		const findByShareToken = vi.fn();
		const repo = { findByShareToken } as unknown as IVotingRepository;
		const res = await new ResolveShareToken(repo).execute("   ");
		expect(isErr(res)).toBe(true);
		if (isErr(res)) expect(res.error).toBeInstanceOf(NotFoundError);
		expect(findByShareToken).not.toHaveBeenCalled();
	});
});

// ── route redirect ─────────────────────────────────────────────────────────

const routeMocks = vi.hoisted(() => ({
	auth: vi.fn(),
	resolve: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({ auth: routeMocks.auth }));
vi.mock("@/application/composition/voting", () => ({
	resolveResolveShareTokenUseCase: () => ({ execute: routeMocks.resolve }),
}));

import { GET as shareRedirect } from "@/app/v/s/[token]/route";

function ctx(token: string) {
	return { params: Promise.resolve({ token }) };
}

describe("GET /v/s/[token]", () => {
	it("token dikenal → redirect 307 ke /voting/<id>", async () => {
		routeMocks.resolve.mockResolvedValueOnce(ok({ id: "v-9" }));
		const req = new NextRequest("http://localhost/v/s/tok123");
		const res = await shareRedirect(req, ctx("tok123"));
		expect(res.status).toBe(307);
		expect(res.headers.get("location")).toBe("http://localhost/voting/v-9");
		expect(routeMocks.resolve).toHaveBeenCalledWith("tok123");
	});

	it("token tak dikenal → 404", async () => {
		routeMocks.resolve.mockResolvedValueOnce(
			err(new NotFoundError("Link voting tidak ditemukan.")),
		);
		const req = new NextRequest("http://localhost/v/s/nope");
		const res = await shareRedirect(req, ctx("nope"));
		expect(res.status).toBe(404);
	});
});

import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

import { ok } from "@/shared-kernel/result";

const mocks = vi.hoisted(() => ({
	auth: vi.fn(),
	updateVoting: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({
	auth: mocks.auth,
}));

vi.mock("@/application/composition/voting", () => ({
	resolveUpdateVotingUseCase: () => ({ execute: mocks.updateVoting }),
}));

import { PATCH as updateVoting } from "@/app/api/v1/voting/[id]/route";

const superadminSession = {
	user: {
		id: "sa-1",
		role: "SUPERADMIN",
		roles: ["SUPERADMIN"],
		mustChangePassword: false,
		bidangId: null,
		bidangSlug: null,
		inisial: "SA",
	},
};

function votingMock(overrides: Record<string, unknown> = {}) {
	return {
		toJSON: () => ({
			id: "v-1",
			judul: "Penghargaan Triwulan III",
			deskripsi: null,
			mulaiPada: new Date().toISOString(),
			berakhirPada: new Date().toISOString(),
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString(),
			...overrides,
		}),
	};
}

function makeRequest(body: unknown) {
	return new NextRequest("http://localhost/api/v1/voting/v-1", {
		method: "PATCH",
		body: JSON.stringify(body),
		headers: { "content-type": "application/json" },
	});
}

function makeCtx(id: string) {
	return { params: Promise.resolve({ id }) };
}

describe("PATCH /voting/[id] — deskripsi null diteruskan apa adanya", () => {
	it("deskripsi: null diteruskan sebagai null, bukan undefined, ke use case", async () => {
		mocks.auth.mockResolvedValue(superadminSession);
		mocks.updateVoting.mockResolvedValue(ok(votingMock()));

		const req = makeRequest({ deskripsi: null });
		const res = await updateVoting(req, makeCtx("v-1"));

		expect(res.status).toBe(200);
		expect(mocks.updateVoting).toHaveBeenCalledWith(
			"v-1",
			expect.objectContaining({ deskripsi: null }),
		);
	});

	it("deskripsi tidak dikirim → undefined ke use case (field tidak disentuh)", async () => {
		mocks.auth.mockResolvedValue(superadminSession);
		mocks.updateVoting.mockResolvedValue(ok(votingMock()));

		const req = makeRequest({ judul: "Judul Baru" });
		const res = await updateVoting(req, makeCtx("v-1"));

		expect(res.status).toBe(200);
		expect(mocks.updateVoting).toHaveBeenCalledWith(
			"v-1",
			expect.objectContaining({ deskripsi: undefined }),
		);
	});
});

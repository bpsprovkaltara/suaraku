import { beforeEach, describe, expect, it, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";
import { NextRequest } from "next/server";

import { ok } from "@/shared-kernel/result";

const mocks = hoisted(() => ({
	auth: vi.fn(),
	updateVoting: vi.fn(),
	deleteVoting: vi.fn(),
	forceCloseVoting: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({
	auth: mocks.auth,
}));

vi.mock("@/application/composition/voting", () => ({
	resolveUpdateVotingUseCase: () => ({ execute: mocks.updateVoting }),
	resolveDeleteVotingUseCase: () => ({ execute: mocks.deleteVoting }),
	resolveForceCloseVotingUseCase: () => ({ execute: mocks.forceCloseVoting }),
}));

import {
	DELETE as deleteVoting,
	PATCH as updateVoting,
} from "@/app/api/v1/voting/[id]/route";
import { POST as tutupPaksaVoting } from "@/app/api/v1/voting/[id]/tutup-paksa/route";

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

beforeEach(() => {
	vi.clearAllMocks();
});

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

describe("DELETE /voting/[id]", () => {
	it("superadmin berhasil menghapus → 204 No Content", async () => {
		mocks.auth.mockResolvedValue(superadminSession);
		mocks.deleteVoting.mockResolvedValue(ok(undefined));

		const req = new NextRequest("http://localhost/api/v1/voting/v-1", {
			method: "DELETE",
		});
		const res = await deleteVoting(req, makeCtx("v-1"));

		expect(res.status).toBe(204);
		expect(mocks.deleteVoting).toHaveBeenCalledWith("v-1");
	});

	it("role pegawai ditolak → 403 Forbidden", async () => {
		mocks.auth.mockResolvedValue({
			user: {
				...superadminSession.user,
				role: "PEGAWAI",
				roles: ["PEGAWAI"],
			},
		});

		const req = new NextRequest("http://localhost/api/v1/voting/v-1", {
			method: "DELETE",
		});
		const res = await deleteVoting(req, makeCtx("v-1"));

		expect(res.status).toBe(403);
		expect(mocks.deleteVoting).not.toHaveBeenCalled();
	});
});

describe("POST /voting/[id]/tutup-paksa", () => {
	it("superadmin berhasil menutup paksa → 200 OK", async () => {
		mocks.auth.mockResolvedValue(superadminSession);
		mocks.forceCloseVoting.mockResolvedValue(
			ok(votingMock({ ditutupPaksaPada: new Date().toISOString() })),
		);

		const req = new NextRequest("http://localhost/api/v1/voting/v-1/tutup-paksa", {
			method: "POST",
		});
		const res = await tutupPaksaVoting(req, makeCtx("v-1"));

		expect(res.status).toBe(200);
		expect(mocks.forceCloseVoting).toHaveBeenCalledWith("v-1");
	});

	it("role pegawai ditolak → 403 Forbidden", async () => {
		mocks.auth.mockResolvedValue({
			user: {
				...superadminSession.user,
				role: "PEGAWAI",
				roles: ["PEGAWAI"],
			},
		});

		const req = new NextRequest("http://localhost/api/v1/voting/v-1/tutup-paksa", {
			method: "POST",
		});
		const res = await tutupPaksaVoting(req, makeCtx("v-1"));

		expect(res.status).toBe(403);
		expect(mocks.forceCloseVoting).not.toHaveBeenCalled();
	});
});

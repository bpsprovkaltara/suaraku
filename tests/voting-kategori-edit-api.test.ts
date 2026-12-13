import { beforeEach, describe, expect, it, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";
import { NextRequest } from "next/server";

import { ok } from "@/shared-kernel/result";

const mocks = hoisted(() => ({
	auth: vi.fn(),
	getKategoriUntukEdit: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({
	auth: mocks.auth,
}));

vi.mock("@/application/composition/voting", () => ({
	resolveGetVotingKategoriUntukEditUseCase: () => ({
		execute: mocks.getKategoriUntukEdit,
	}),
}));

import { GET as getKategoriEdit } from "@/app/api/v1/voting/[id]/kategori-edit/route";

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

function makeCtx(id: string) {
	return { params: Promise.resolve({ id }) };
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("GET /voting/[id]/kategori-edit", () => {
	it("superadmin berhasil → 200 dengan payload kategori", async () => {
		mocks.auth.mockResolvedValue(superadminSession);
		mocks.getKategoriUntukEdit.mockResolvedValue(
			ok([
				{
					id: "k-1",
					label: "Pegawai Terbaik",
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidat: [
						{ pegawaiId: "u-1", jumlahSuara: 3 },
						{ pegawaiId: "u-2", jumlahSuara: 0 },
					],
				},
			]),
		);

		const req = new NextRequest(
			"http://localhost/api/v1/voting/v-1/kategori-edit",
		);
		const res = await getKategoriEdit(req, makeCtx("v-1"));

		expect(res.status).toBe(200);
		expect(mocks.getKategoriUntukEdit).toHaveBeenCalledWith("v-1");
	});

	it("role pegawai ditolak → 403 Forbidden", async () => {
		mocks.auth.mockResolvedValue({
			user: {
				...superadminSession.user,
				role: "PEGAWAI",
				roles: ["PEGAWAI"],
			},
		});

		const req = new NextRequest(
			"http://localhost/api/v1/voting/v-1/kategori-edit",
		);
		const res = await getKategoriEdit(req, makeCtx("v-1"));

		expect(res.status).toBe(403);
		expect(mocks.getKategoriUntukEdit).not.toHaveBeenCalled();
	});
});

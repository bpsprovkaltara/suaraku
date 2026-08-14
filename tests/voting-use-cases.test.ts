import { describe, expect, it, vi } from "vitest";

import { Voting } from "@/core/entities/Voting";
import type { Actor } from "@/core/auth/Actor";
import type { VotingKategoriContext } from "@/core/repositories/IVotingRepository";
import { CastBallot } from "@/core/use-cases/voting/CastBallot";
import type {
	CreateVotingDTO,
	IVotingRepository,
	VotingDetailDTO,
} from "@/core/repositories/IVotingRepository";
import { CreateVoting } from "@/core/use-cases/voting/CreateVoting";
import { DeleteVoting } from "@/core/use-cases/voting/DeleteVoting";
import { ForceCloseVoting } from "@/core/use-cases/voting/ForceCloseVoting";
import { GetVoting } from "@/core/use-cases/voting/GetVoting";
import { UpdateVoting } from "@/core/use-cases/voting/UpdateVoting";
import { isErr, isOk } from "@/shared-kernel/result";

const NOW = new Date("2026-08-10T00:00:00.000Z");
const now = () => NOW;

function makeVoting(
	over: Partial<Parameters<typeof Voting.create>[0]> = {},
): Voting {
	return Voting.create({
		id: "v-1",
		judul: "Penghargaan Triwulan III",
		deskripsi: null,
		mulaiPada: new Date("2026-08-01T00:00:00.000Z"),
		berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
		ditutupPaksaPada: null,
		shareToken: "tok123abc",
		createdAt: NOW,
		updatedAt: NOW,
		...over,
	});
}

function createDTO(over: Partial<CreateVotingDTO> = {}): CreateVotingDTO {
	return {
		judul: "Penghargaan Triwulan III",
		deskripsi: null,
		mulaiPada: new Date("2026-08-20T00:00:00.000Z"),
		berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
		kategori: [
			{
				label: "Pegawai Terbaik",
				deskripsi: null,
				minPilih: 1,
				maxPilih: 1,
				urutan: 0,
				kandidatIds: ["u-1", "u-2"],
			},
		],
		...over,
	};
}

describe("CreateVoting", () => {
	it("kategori berkandidat kurang dari 2 ditolak", async () => {
		const res = await new CreateVoting({} as IVotingRepository, now).execute(
			createDTO({
				kategori: [
					{
						label: "Pegawai Terbaik",
						deskripsi: null,
						minPilih: 1,
						maxPilih: 1,
						urutan: 0,
						kandidatIds: ["u-1"],
					},
				],
			}),
		);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("maxPilih melebihi jumlah kandidat ditolak", async () => {
		const res = await new CreateVoting({} as IVotingRepository, now).execute(
			createDTO({
				kategori: [
					{
						label: "Pegawai Terbaik",
						deskripsi: null,
						minPilih: 1,
						maxPilih: 5,
						urutan: 0,
						kandidatIds: ["u-1", "u-2"],
					},
				],
			}),
		);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("berakhirPada yang sudah lewat ditolak", async () => {
		const res = await new CreateVoting({} as IVotingRepository, now).execute(
			createDTO({
				mulaiPada: new Date("2026-07-01T00:00:00.000Z"),
				berakhirPada: new Date("2026-08-01T00:00:00.000Z"),
			}),
		);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("jalur sukses meneruskan DTO ke repository", async () => {
		const create = vi.fn(async () => makeVoting());
		const res = await new CreateVoting(
			{ create } as unknown as IVotingRepository,
			now,
		).execute(createDTO());
		expect(isOk(res)).toBe(true);
		expect(create).toHaveBeenCalledOnce();
	});
});

// Voting yang sedang BERLANGSUNG pada NOW (1 Agt → 31 Agt, sekarang 10 Agt).
const berlangsung = () => makeVoting();
// Voting yang sudah SELESAI pada NOW.
const selesai = () =>
	makeVoting({
		mulaiPada: new Date("2026-06-01T00:00:00.000Z"),
		berakhirPada: new Date("2026-06-30T00:00:00.000Z"),
	});
// Voting yang belum mulai pada NOW.
const terjadwal = () =>
	makeVoting({
		mulaiPada: new Date("2026-09-01T00:00:00.000Z"),
		berakhirPada: new Date("2026-09-30T00:00:00.000Z"),
	});

function repoWith(voting: Voting) {
	return {
		findById: async () => voting,
		update: vi.fn(async () => voting),
		replaceKategori: vi.fn(async () => undefined),
	} as unknown as IVotingRepository;
}

describe("UpdateVoting", () => {
	it("voting tidak ada → NOT_FOUND", async () => {
		const res = await new UpdateVoting(
			{ findById: async () => null } as unknown as IVotingRepository,
			now,
		).execute("v-x", { judul: "Baru" });
		expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
	});

	it("BERLANGSUNG: ubah mulaiPada ditolak", async () => {
		const res = await new UpdateVoting(repoWith(berlangsung()), now).execute(
			"v-1",
			{
				mulaiPada: new Date("2026-08-05T00:00:00.000Z"),
			},
		);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("BERLANGSUNG: mundurkan berakhirPada ditolak", async () => {
		const res = await new UpdateVoting(repoWith(berlangsung()), now).execute(
			"v-1",
			{
				berakhirPada: new Date("2026-08-20T00:00:00.000Z"),
			},
		);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("BERLANGSUNG: perpanjang berakhirPada diterima", async () => {
		const res = await new UpdateVoting(repoWith(berlangsung()), now).execute(
			"v-1",
			{
				berakhirPada: new Date("2026-09-15T00:00:00.000Z"),
			},
		);
		expect(isOk(res)).toBe(true);
	});

	it("BERLANGSUNG: ganti kategori ditolak", async () => {
		const res = await new UpdateVoting(repoWith(berlangsung()), now).execute(
			"v-1",
			{
				kategori: [],
			},
		);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("SELESAI: judul boleh diubah", async () => {
		const res = await new UpdateVoting(repoWith(selesai()), now).execute(
			"v-1",
			{
				judul: "Judul Arsip",
			},
		);
		expect(isOk(res)).toBe(true);
	});

	it("SELESAI: ubah waktu ditolak", async () => {
		const res = await new UpdateVoting(repoWith(selesai()), now).execute(
			"v-1",
			{
				berakhirPada: new Date("2026-12-31T00:00:00.000Z"),
			},
		);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("TERJADWAL: waktu dan kategori boleh diubah", async () => {
		const repo = repoWith(terjadwal());
		const res = await new UpdateVoting(repo, now).execute("v-1", {
			mulaiPada: new Date("2026-09-05T00:00:00.000Z"),
			kategori: [
				{
					label: "Pegawai Terdisiplin",
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidatIds: ["u-1", "u-2"],
				},
			],
		});
		expect(isOk(res)).toBe(true);
		expect(repo.replaceKategori).toHaveBeenCalledOnce();
	});

	it("kunci tidak bisa dilewati dengan mengirim tanggal yang membuat status tampak TERJADWAL", async () => {
		// Voting sedang BERLANGSUNG. Payload mencoba memundurkan mulaiPada ke masa
		// depan sekaligus mengganti kategori — kalau status dihitung dari tanggal
		// yang diajukan, ini akan lolos dan menghapus semua suara lewat cascade.
		const repo = repoWith(berlangsung());
		const res = await new UpdateVoting(repo, now).execute("v-1", {
			mulaiPada: new Date("2026-12-01T00:00:00.000Z"),
			berakhirPada: new Date("2026-12-31T00:00:00.000Z"),
			kategori: [],
		});
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(repo.replaceKategori).not.toHaveBeenCalled();
	});
});

describe("DeleteVoting", () => {
	it("TERJADWAL: dihapus", async () => {
		const del = vi.fn(async () => undefined);
		const repo = {
			findById: async () => terjadwal(),
			delete: del,
		} as unknown as IVotingRepository;
		const res = await new DeleteVoting(repo, now).execute("v-1");
		expect(isOk(res)).toBe(true);
		expect(del).toHaveBeenCalledOnce();
	});

	it("BERLANGSUNG: ditolak dan repository tidak disentuh", async () => {
		const del = vi.fn(async () => undefined);
		const repo = {
			findById: async () => berlangsung(),
			delete: del,
		} as unknown as IVotingRepository;
		const res = await new DeleteVoting(repo, now).execute("v-1");
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(del).not.toHaveBeenCalled();
	});

	it("SELESAI: ditolak — arsip permanen", async () => {
		const del = vi.fn(async () => undefined);
		const repo = {
			findById: async () => selesai(),
			delete: del,
		} as unknown as IVotingRepository;
		const res = await new DeleteVoting(repo, now).execute("v-1");
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(del).not.toHaveBeenCalled();
	});

	it("voting tidak ada → NOT_FOUND", async () => {
		const repo = { findById: async () => null } as unknown as IVotingRepository;
		const res = await new DeleteVoting(repo, now).execute("v-x");
		expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
	});
});

const actor: Actor = { id: "u-9", role: "PEGAWAI", bidangId: null };

function ctx(over: Partial<VotingKategoriContext> = {}): VotingKategoriContext {
	return {
		id: "k-1",
		votingId: "v-1",
		minPilih: 1,
		maxPilih: 2,
		mulaiPada: new Date("2026-08-01T00:00:00.000Z"),
		berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
		kandidatIds: ["c-1", "c-2", "c-3"],
		...over,
	};
}

function ballotRepo(
	context: VotingKategoriContext | null,
	replace = vi.fn(async () => undefined),
) {
	return {
		repo: {
			findKategoriContext: async () => context,
			replaceSuara: replace,
		} as unknown as IVotingRepository,
		replace,
	};
}

describe("CastBallot", () => {
	it("kategori tidak ada → NOT_FOUND", async () => {
		const { repo } = ballotRepo(null);
		const res = await new CastBallot(repo, now).execute(actor, "k-x", ["c-1"]);
		expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
	});

	it("voting belum dibuka → VALIDATION", async () => {
		const { repo } = ballotRepo(
			ctx({
				mulaiPada: new Date("2026-09-01T00:00:00.000Z"),
				berakhirPada: new Date("2026-09-30T00:00:00.000Z"),
			}),
		);
		const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1"]);
		expect(isErr(res) && res.error.message).toMatch(/belum dibuka/i);
	});

	it("voting sudah ditutup → VALIDATION", async () => {
		const { repo } = ballotRepo(
			ctx({
				mulaiPada: new Date("2026-06-01T00:00:00.000Z"),
				berakhirPada: new Date("2026-06-30T00:00:00.000Z"),
			}),
		);
		const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1"]);
		expect(isErr(res) && res.error.message).toMatch(/sudah ditutup/i);
	});

	it("voting sudah ditutup paksa → VALIDATION", async () => {
		const { repo } = ballotRepo(
			ctx({
				mulaiPada: new Date("2026-08-01T00:00:00.000Z"),
				berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
				ditutupPaksaPada: new Date("2026-08-05T00:00:00.000Z"),
			}),
		);
		const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1"]);
		expect(isErr(res) && res.error.message).toMatch(/sudah ditutup/i);
	});

	it("kandidat bukan milik kategori ini → VALIDATION", async () => {
		const { repo } = ballotRepo(ctx());
		const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-99"]);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("kandidat ganda → VALIDATION", async () => {
		const { repo } = ballotRepo(ctx());
		const res = await new CastBallot(repo, now).execute(actor, "k-1", [
			"c-1",
			"c-1",
		]);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("array kosong ditolak — tidak ada penarikan suara", async () => {
		const { repo, replace } = ballotRepo(ctx());
		const res = await new CastBallot(repo, now).execute(actor, "k-1", []);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(replace).not.toHaveBeenCalled();
	});

	it("di bawah minPilih → VALIDATION", async () => {
		const { repo } = ballotRepo(ctx({ minPilih: 2, maxPilih: 3 }));
		const res = await new CastBallot(repo, now).execute(actor, "k-1", ["c-1"]);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("di atas maxPilih → VALIDATION", async () => {
		const { repo } = ballotRepo(ctx({ minPilih: 1, maxPilih: 2 }));
		const res = await new CastBallot(repo, now).execute(actor, "k-1", [
			"c-1",
			"c-2",
			"c-3",
		]);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("jalur sukses menulis surat suara", async () => {
		const { repo, replace } = ballotRepo(ctx());
		const res = await new CastBallot(repo, now).execute(actor, "k-1", [
			"c-1",
			"c-2",
		]);
		expect(isOk(res)).toBe(true);
		expect(replace).toHaveBeenCalledWith("u-9", "k-1", ["c-1", "c-2"]);
	});

	it("mengganti pilihan meneruskan daftar baru apa adanya", async () => {
		const { repo, replace } = ballotRepo(ctx());
		await new CastBallot(repo, now).execute(actor, "k-1", ["c-3"]);
		expect(replace).toHaveBeenCalledWith("u-9", "k-1", ["c-3"]);
	});
});

function detail(status: VotingDetailDTO["status"]): VotingDetailDTO {
	return {
		id: "v-1",
		judul: "Penghargaan Triwulan III",
		deskripsi: null,
		mulaiPada: "2026-08-01T00:00:00.000Z",
		berakhirPada: "2026-08-31T00:00:00.000Z",
		shareToken: "tok123abc",
		status,
		jumlahPemilih: 18,
		totalPemilih: 42,
		kategori: [
			{
				id: "k-1",
				label: "Pegawai Terbaik",
				deskripsi: null,
				minPilih: 1,
				maxPilih: 1,
				urutan: 0,
				kandidat: [],
				pilihanSaya: [],
				hasil: [
					{
						id: "c-1",
						pegawaiId: "u-1",
						nama: "Andi",
						foto: null,
						unitKerja: null,
						aktif: true,
						suara: 3,
						pemenang: true,
					},
				],
			},
		],
	};
}

describe("GetVoting", () => {
	it("voting tidak ada → NOT_FOUND", async () => {
		const repo = {
			findDetail: async () => null,
		} as unknown as IVotingRepository;
		const res = await new GetVoting(repo).execute(actor, "v-x");
		expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
	});

	it("BERLANGSUNG: hasil dibuang", async () => {
		const repo = {
			findDetail: async () => detail("BERLANGSUNG"),
		} as unknown as IVotingRepository;
		const res = await new GetVoting(repo).execute(actor, "v-1");
		expect(isOk(res) && res.value.kategori[0].hasil).toBeUndefined();
		// Partisipasi live juga disembunyikan selama BERLANGSUNG.
		expect(isOk(res) && res.value.jumlahPemilih).toBeUndefined();
		expect(isOk(res) && res.value.totalPemilih).toBeUndefined();
	});

	it("TERJADWAL: hasil dibuang", async () => {
		const repo = {
			findDetail: async () => detail("TERJADWAL"),
		} as unknown as IVotingRepository;
		const res = await new GetVoting(repo).execute(actor, "v-1");
		expect(isOk(res) && res.value.kategori[0].hasil).toBeUndefined();
		expect(isOk(res) && res.value.jumlahPemilih).toBeUndefined();
	});

	it("SELESAI: hasil diteruskan", async () => {
		const repo = {
			findDetail: async () => detail("SELESAI"),
		} as unknown as IVotingRepository;
		const res = await new GetVoting(repo).execute(actor, "v-1");
		expect(isOk(res) && res.value.kategori[0].hasil?.[0].pemenang).toBe(true);
		// Ringkasan partisipasi keluar hanya setelah tutup.
		expect(isOk(res) && res.value.jumlahPemilih).toBe(18);
		expect(isOk(res) && res.value.totalPemilih).toBe(42);
	});
});

describe("ForceCloseVoting", () => {
	it("voting tidak ada → NOT_FOUND", async () => {
		const repo = {
			findById: async () => null,
		} as unknown as IVotingRepository;
		const res = await new ForceCloseVoting(repo, now).execute("v-x");
		expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
	});

	it("voting TERJADWAL ditolak → VALIDATION", async () => {
		const repo = {
			findById: async () =>
				makeVoting({
					mulaiPada: new Date("2026-09-01T00:00:00.000Z"),
					berakhirPada: new Date("2026-09-30T00:00:00.000Z"),
				}),
		} as unknown as IVotingRepository;
		const res = await new ForceCloseVoting(repo, now).execute("v-1");
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(isErr(res) && res.error.message).toMatch(/belum dimulai/i);
	});

	it("voting sudah SELESAI ditolak → VALIDATION", async () => {
		const repo = {
			findById: async () =>
				makeVoting({
					mulaiPada: new Date("2026-06-01T00:00:00.000Z"),
					berakhirPada: new Date("2026-06-30T00:00:00.000Z"),
				}),
		} as unknown as IVotingRepository;
		const res = await new ForceCloseVoting(repo, now).execute("v-1");
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(isErr(res) && res.error.message).toMatch(/sudah selesai/i);
	});

	it("voting yang sudah pernah ditutup paksa ditolak → VALIDATION", async () => {
		const repo = {
			findById: async () =>
				makeVoting({
					mulaiPada: new Date("2026-08-01T00:00:00.000Z"),
					berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
					ditutupPaksaPada: new Date("2026-08-05T00:00:00.000Z"),
				}),
		} as unknown as IVotingRepository;
		const res = await new ForceCloseVoting(repo, now).execute("v-1");
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(isErr(res) && res.error.message).toMatch(/sudah selesai/i);
	});

	it("voting BERLANGSUNG berhasil ditutup paksa → repo.forceClose dipanggil", async () => {
		const forceCloseFn = vi.fn(async (id: string, at?: Date) =>
			makeVoting({ id, ditutupPaksaPada: at ?? NOW }),
		);
		const repo = {
			findById: async () =>
				makeVoting({
					mulaiPada: new Date("2026-08-01T00:00:00.000Z"),
					berakhirPada: new Date("2026-08-31T00:00:00.000Z"),
					ditutupPaksaPada: null,
				}),
			forceClose: forceCloseFn,
		} as unknown as IVotingRepository;

		const res = await new ForceCloseVoting(repo, now).execute("v-1");
		expect(isOk(res)).toBe(true);
		expect(forceCloseFn).toHaveBeenCalledWith("v-1", NOW);
		if (isOk(res)) {
			expect(res.value.ditutupPaksaPada).toEqual(NOW);
		}
	});
});

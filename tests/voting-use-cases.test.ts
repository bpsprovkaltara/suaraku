import { describe, expect, it, vi } from "bun:test";
import { mocked } from "./helpers/bun-compat";

import { Voting } from "@/core/entities/Voting";
import type { Actor } from "@/core/auth/Actor";
import type { VotingKategoriContext } from "@/core/repositories/IVotingRepository";
import { CastBallot } from "@/core/use-cases/voting/CastBallot";
import type {
	CreateVotingDTO,
	IVotingRepository,
	VotingDetailDTO,
	VotingKategoriEditDTO,
} from "@/core/repositories/IVotingRepository";
import { CreateVoting } from "@/core/use-cases/voting/CreateVoting";
import { DeleteVoting } from "@/core/use-cases/voting/DeleteVoting";
import { ForceCloseVoting } from "@/core/use-cases/voting/ForceCloseVoting";
import { GetVoting } from "@/core/use-cases/voting/GetVoting";
import { GetVotingKategoriUntukEdit } from "@/core/use-cases/voting/GetVotingKategoriUntukEdit";
import { UpdateVoting } from "@/core/use-cases/voting/UpdateVoting";
import { isErr, isOk } from "@/shared-kernel/result";
import { assertOk } from "./helpers/assert-result";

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

function repoWith(
	voting: Voting,
	kategoriEdit: VotingKategoriEditDTO[] = [],
) {
	return {
		findById: async () => voting,
		update: vi.fn(async () => voting),
		listKategoriUntukEdit: vi.fn(async () => kategoriEdit),
		syncKategori: vi.fn(async () => undefined),
	} as unknown as IVotingRepository;
}

function katEdit(
	over: Partial<Omit<VotingKategoriEditDTO, "kandidat">> & {
		kandidat?: VotingKategoriEditDTO["kandidat"];
	} = {},
): VotingKategoriEditDTO {
	return {
		id: "k-1",
		label: "Pegawai Terbaik",
		deskripsi: null,
		minPilih: 1,
		maxPilih: 1,
		urutan: 0,
		kandidat: [
			{ pegawaiId: "u-1", jumlahSuara: 0 },
			{ pegawaiId: "u-2", jumlahSuara: 0 },
		],
		...over,
	};
}

describe("UpdateVoting", () => {
	it("voting tidak ada → NOT_FOUND", async () => {
		const res = await new UpdateVoting(
			{ findById: async () => null } as unknown as IVotingRepository,
		).execute("v-x", { judul: "Baru" });
		expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
	});

	it("BERLANGSUNG: ubah mulaiPada diterima", async () => {
		const res = await new UpdateVoting(repoWith(berlangsung())).execute(
			"v-1",
			{ mulaiPada: new Date("2026-08-05T00:00:00.000Z") },
		);
		expect(isOk(res)).toBe(true);
	});

	it("BERLANGSUNG: mundurkan berakhirPada diterima", async () => {
		const res = await new UpdateVoting(repoWith(berlangsung())).execute(
			"v-1",
			{ berakhirPada: new Date("2026-08-20T00:00:00.000Z") },
		);
		expect(isOk(res)).toBe(true);
	});

	it("BERLANGSUNG: perpanjang berakhirPada diterima", async () => {
		const res = await new UpdateVoting(repoWith(berlangsung())).execute(
			"v-1",
			{ berakhirPada: new Date("2026-09-15T00:00:00.000Z") },
		);
		expect(isOk(res)).toBe(true);
	});

	it("SELESAI: judul boleh diubah", async () => {
		const res = await new UpdateVoting(repoWith(selesai())).execute("v-1", {
			judul: "Judul Arsip",
		});
		expect(isOk(res)).toBe(true);
	});

	it("SELESAI: ubah mulaiPada dan berakhirPada diterima", async () => {
		const res = await new UpdateVoting(repoWith(selesai())).execute("v-1", {
			mulaiPada: new Date("2026-06-05T00:00:00.000Z"),
			berakhirPada: new Date("2026-12-31T00:00:00.000Z"),
		});
		expect(isOk(res)).toBe(true);
	});

	it("berakhirPada <= mulaiPada tetap ditolak", async () => {
		const res = await new UpdateVoting(repoWith(berlangsung())).execute(
			"v-1",
			{ berakhirPada: new Date("2026-08-01T00:00:00.000Z") },
		);
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
	});

	it("TERJADWAL: waktu dan kategori boleh diubah", async () => {
		const repo = repoWith(terjadwal());
		const res = await new UpdateVoting(repo).execute("v-1", {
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
		expect(repo.syncKategori).toHaveBeenCalledOnce();
		const plan = mocked(repo.syncKategori).mock.calls[0]![1];
		expect(plan.create).toHaveLength(1);
		expect(plan.update).toHaveLength(0);
		expect(plan.deleteIds).toHaveLength(0);
	});

	it("kategori tanpa suara: boleh diedit bebas", async () => {
		const repo = repoWith(berlangsung(), [katEdit()]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [
				{
					id: "k-1",
					label: "Nama Baru",
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidatIds: ["u-1", "u-3"],
				},
			],
		});
		expect(isOk(res)).toBe(true);
		const plan = mocked(repo.syncKategori).mock.calls[0]![1];
		expect(plan.update).toEqual([
			expect.objectContaining({ id: "k-1", label: "Nama Baru" }),
		]);
	});

	it("kategori tanpa suara: boleh dihapus", async () => {
		const repo = repoWith(berlangsung(), [katEdit()]);
		const res = await new UpdateVoting(repo).execute("v-1", { kategori: [] });
		expect(isOk(res)).toBe(true);
		const plan = mocked(repo.syncKategori).mock.calls[0]![1];
		expect(plan.deleteIds).toEqual(["k-1"]);
	});

	it("kategori baru tanpa suara: boleh ditambahkan", async () => {
		const repo = repoWith(berlangsung(), [katEdit()]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [
				{
					id: "k-1",
					label: "Pegawai Terbaik",
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidatIds: ["u-1", "u-2"],
				},
				{
					label: "Kategori Baru",
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 1,
					kandidatIds: ["u-3", "u-4"],
				},
			],
		});
		expect(isOk(res)).toBe(true);
		const plan = mocked(repo.syncKategori).mock.calls[0]![1];
		expect(plan.create).toEqual([
			expect.objectContaining({ label: "Kategori Baru" }),
		]);
	});

	it("kategori dengan kandidat bersuara: mengubah label/min-maks tetap diterima selama kandidat tak disentuh", async () => {
		const existing = katEdit({
			kandidat: [{ pegawaiId: "u-1", jumlahSuara: 3 }, { pegawaiId: "u-2", jumlahSuara: 0 }],
		});
		const repo = repoWith(berlangsung(), [existing]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [
				{
					id: "k-1",
					label: "Nama Diubah",
					deskripsi: null,
					minPilih: 1,
					maxPilih: 2,
					urutan: 0,
					kandidatIds: ["u-1", "u-2"],
				},
			],
		});
		expect(isOk(res)).toBe(true);
		const plan = mocked(repo.syncKategori).mock.calls[0]![1];
		expect(plan.update).toEqual([
			expect.objectContaining({ id: "k-1", label: "Nama Diubah", maxPilih: 2 }),
		]);
	});

	it("menambah kandidat baru ke kategori bersuara diterima tanpa konfirmasi", async () => {
		const existing = katEdit({
			kandidat: [{ pegawaiId: "u-1", jumlahSuara: 3 }, { pegawaiId: "u-2", jumlahSuara: 0 }],
		});
		const repo = repoWith(berlangsung(), [existing]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [
				{
					id: "k-1",
					label: existing.label,
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidatIds: ["u-1", "u-2", "u-3"],
				},
			],
		});
		expect(isOk(res)).toBe(true);
		expect(repo.syncKategori).toHaveBeenCalledOnce();
	});

	it("menghapus kandidat tanpa suara dari kategori bersuara diterima tanpa konfirmasi", async () => {
		const existing = katEdit({
			kandidat: [{ pegawaiId: "u-1", jumlahSuara: 3 }, { pegawaiId: "u-2", jumlahSuara: 0 }, { pegawaiId: "u-3", jumlahSuara: 0 }],
		});
		const repo = repoWith(berlangsung(), [existing]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [
				{
					id: "k-1",
					label: existing.label,
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidatIds: ["u-1", "u-2"],
				},
			],
		});
		expect(isOk(res)).toBe(true);
		expect(repo.syncKategori).toHaveBeenCalledOnce();
	});

	it("menghapus kandidat bersuara tanpa konfirmasi ditolak", async () => {
		const existing = katEdit({
			kandidat: [{ pegawaiId: "u-1", jumlahSuara: 3 }, { pegawaiId: "u-2", jumlahSuara: 0 }],
		});
		const repo = repoWith(berlangsung(), [existing]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [
				{
					id: "k-1",
					label: existing.label,
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidatIds: ["u-2", "u-3"],
				},
			],
		});
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(repo.syncKategori).not.toHaveBeenCalled();
	});

	it("menghapus kandidat bersuara dengan konfirmasi diterima", async () => {
		const existing = katEdit({
			kandidat: [{ pegawaiId: "u-1", jumlahSuara: 3 }, { pegawaiId: "u-2", jumlahSuara: 0 }],
		});
		const repo = repoWith(berlangsung(), [existing]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [
				{
					id: "k-1",
					label: existing.label,
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidatIds: ["u-2", "u-3"],
				},
			],
			konfirmasiHapusKandidatBersuara: ["u-1"],
		});
		expect(isOk(res)).toBe(true);
		const plan = mocked(repo.syncKategori).mock.calls[0]![1];
		expect(plan.update).toEqual([
			expect.objectContaining({ id: "k-1", kandidatIds: ["u-2", "u-3"] }),
		]);
	});

	it("menghapus kategori berisi kandidat bersuara tanpa konfirmasi ditolak", async () => {
		const existing = katEdit({
			kandidat: [{ pegawaiId: "u-1", jumlahSuara: 3 }, { pegawaiId: "u-2", jumlahSuara: 0 }],
		});
		const repo = repoWith(berlangsung(), [existing]);
		const res = await new UpdateVoting(repo).execute("v-1", { kategori: [] });
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(repo.syncKategori).not.toHaveBeenCalled();
	});

	it("menghapus kategori berisi kandidat bersuara dengan konfirmasi diterima", async () => {
		const existing = katEdit({
			kandidat: [{ pegawaiId: "u-1", jumlahSuara: 3 }, { pegawaiId: "u-2", jumlahSuara: 0 }],
		});
		const repo = repoWith(berlangsung(), [existing]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [],
			konfirmasiHapusKandidatBersuara: ["u-1"],
		});
		expect(isOk(res)).toBe(true);
		const plan = mocked(repo.syncKategori).mock.calls[0]![1];
		expect(plan.deleteIds).toEqual(["k-1"]);
	});

	it("kategori: id yang tidak dikenal di voting ini ditolak", async () => {
		const repo = repoWith(berlangsung(), [katEdit()]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [
				{
					id: "k-tak-dikenal",
					label: "Apa Saja",
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidatIds: ["u-1", "u-2"],
				},
			],
		});
		expect(isErr(res) && res.error.code).toBe("VALIDATION");
		expect(repo.syncKategori).not.toHaveBeenCalled();
	});

	it("kategori campuran: bersuara diedit bebas, bersuara-dihapus-terkonfirmasi, baru ditambahkan — satu syncKategori", async () => {
		const bersuara = katEdit({
			id: "k-a",
			kandidat: [{ pegawaiId: "u-1", jumlahSuara: 5 }, { pegawaiId: "u-2", jumlahSuara: 0 }],
		});
		const dihapusTerkonfirmasi = katEdit({
			id: "k-b",
			label: "Dihapus",
			kandidat: [{ pegawaiId: "u-3", jumlahSuara: 2 }],
		});
		const repo = repoWith(berlangsung(), [bersuara, dihapusTerkonfirmasi]);
		const res = await new UpdateVoting(repo).execute("v-1", {
			kategori: [
				{
					id: bersuara.id,
					label: "Bebas Diubah",
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 0,
					kandidatIds: ["u-1", "u-2"],
				},
				{
					label: "Kategori Baru",
					deskripsi: null,
					minPilih: 1,
					maxPilih: 1,
					urutan: 1,
					kandidatIds: ["u-4", "u-5"],
				},
			],
			konfirmasiHapusKandidatBersuara: ["u-3"],
		});
		expect(isOk(res)).toBe(true);
		expect(repo.syncKategori).toHaveBeenCalledOnce();
		const plan = mocked(repo.syncKategori).mock.calls[0]![1];
		expect(plan.update).toEqual([
			expect.objectContaining({ id: "k-a", label: "Bebas Diubah" }),
		]);
		expect(plan.create).toEqual([
			expect.objectContaining({ label: "Kategori Baru" }),
		]);
		expect(plan.deleteIds).toEqual(["k-b"]);
	});
});

describe("DeleteVoting", () => {
	it("TERJADWAL: dihapus", async () => {
		const del = vi.fn(async () => undefined);
		const repo = {
			findById: async () => terjadwal(),
			delete: del,
		} as unknown as IVotingRepository;
		const res = await new DeleteVoting(repo).execute("v-1");
		expect(isOk(res)).toBe(true);
		expect(del).toHaveBeenCalledOnce();
	});

	it("BERLANGSUNG: dihapus", async () => {
		const del = vi.fn(async () => undefined);
		const repo = {
			findById: async () => berlangsung(),
			delete: del,
		} as unknown as IVotingRepository;
		const res = await new DeleteVoting(repo).execute("v-1");
		expect(isOk(res)).toBe(true);
		expect(del).toHaveBeenCalledOnce();
	});

	it("SELESAI: dihapus", async () => {
		const del = vi.fn(async () => undefined);
		const repo = {
			findById: async () => selesai(),
			delete: del,
		} as unknown as IVotingRepository;
		const res = await new DeleteVoting(repo).execute("v-1");
		expect(isOk(res)).toBe(true);
		expect(del).toHaveBeenCalledOnce();
	});

	it("voting tidak ada → NOT_FOUND", async () => {
		const repo = { findById: async () => null } as unknown as IVotingRepository;
		const res = await new DeleteVoting(repo).execute("v-x");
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

describe("GetVotingKategoriUntukEdit", () => {
	it("voting tidak ada → NOT_FOUND", async () => {
		const repo = {
			findById: async () => null,
		} as unknown as IVotingRepository;
		const res = await new GetVotingKategoriUntukEdit(repo).execute("v-x");
		expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
	});

	it("jalur sukses meneruskan hasil repo apa adanya", async () => {
		const list = [katEdit()];
		const repo = {
			findById: async () => berlangsung(),
			listKategoriUntukEdit: async () => list,
		} as unknown as IVotingRepository;
		const res = await new GetVotingKategoriUntukEdit(repo).execute("v-1");
		expect(isOk(res) && res.value).toBe(list);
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
		assertOk(res);
			expect(res.value.ditutupPaksaPada).toEqual(NOW);
	});
});

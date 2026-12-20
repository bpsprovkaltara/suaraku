import { describe, expect, it } from "bun:test";

import type {
	VotingDetailDTO,
	VotingKategoriEditDTO,
} from "@/core/repositories/IVotingRepository";
import {
	buildKategoriFormFromDetail,
	hitungKandidatBersuaraDihapus,
	suaraMapUntukKategori,
} from "@/app/(app)/voting/voting-form-drawer";

function detail(): VotingDetailDTO {
	return {
		id: "v-1",
		judul: "Penghargaan Triwulan III",
		deskripsi: "Deskripsi",
		mulaiPada: "2026-08-01T00:00:00.000Z",
		berakhirPada: "2026-08-31T00:00:00.000Z",
		shareToken: "tok123abc",
		status: "BERLANGSUNG",
		kategori: [
			{
				id: "k-1",
				label: "Bersuara",
				deskripsi: null,
				minPilih: 1,
				maxPilih: 1,
				urutan: 0,
				kandidat: [
					{
						id: "vk-1",
						pegawaiId: "u-1",
						nama: "Andi",
						foto: null,
						unitKerja: null,
						aktif: true,
					},
					{
						id: "vk-9",
						pegawaiId: "u-9",
						nama: "Citra",
						foto: null,
						unitKerja: null,
						aktif: true,
					},
				],
				pilihanSaya: [],
			},
			{
				id: "k-2",
				label: "Bebas",
				deskripsi: null,
				minPilih: 1,
				maxPilih: 1,
				urutan: 1,
				kandidat: [
					{
						id: "vk-2",
						pegawaiId: "u-2",
						nama: "Budi",
						foto: null,
						unitKerja: null,
						aktif: true,
					},
				],
				pilihanSaya: [],
			},
		],
	};
}

describe("buildKategoriFormFromDetail", () => {
	it("memetakan kategori dan kandidat existing apa adanya", () => {
		const result = buildKategoriFormFromDetail(detail());

		expect(result).toEqual([
			{
				id: "k-1",
				label: "Bersuara",
				deskripsi: "",
				minPilih: 1,
				maxPilih: 1,
				kandidatIds: ["u-1", "u-9"],
			},
			{
				id: "k-2",
				label: "Bebas",
				deskripsi: "",
				minPilih: 1,
				maxPilih: 1,
				kandidatIds: ["u-2"],
			},
		]);
	});

	it("deskripsi null dipetakan jadi string kosong", () => {
		const result = buildKategoriFormFromDetail(detail());
		expect(result.every((k) => typeof k.deskripsi === "string")).toBe(true);
	});
});

describe("hitungKandidatBersuaraDihapus", () => {
	const kategoriEdit: VotingKategoriEditDTO[] = [
		{
			id: "k-1",
			label: "Bersuara",
			deskripsi: null,
			minPilih: 1,
			maxPilih: 1,
			urutan: 0,
			kandidat: [
				{ pegawaiId: "u-1", jumlahSuara: 3 },
				{ pegawaiId: "u-9", jumlahSuara: 0 },
			],
		},
		{
			id: "k-2",
			label: "Bebas",
			deskripsi: null,
			minPilih: 1,
			maxPilih: 1,
			urutan: 1,
			kandidat: [{ pegawaiId: "u-2", jumlahSuara: 0 }],
		},
	];
	const nama = new Map([
		["u-1", "Andi"],
		["u-2", "Budi"],
	]);

	it("kandidat bersuara yang tetap ada tidak dianggap hilang", () => {
		const form = buildKategoriFormFromDetail(detail());
		expect(hitungKandidatBersuaraDihapus(form, kategoriEdit, nama)).toEqual([]);
	});

	it("kandidat bersuara yang dicoret dari kategorinya terdeteksi hilang", () => {
		const form = buildKategoriFormFromDetail(detail());
		form[0]!.kandidatIds = [];
		const hasil = hitungKandidatBersuaraDihapus(form, kategoriEdit, nama);
		expect(hasil).toEqual([
			{ pegawaiId: "u-1", nama: "Andi", kategoriLabel: "Bersuara", jumlahSuara: 3 },
		]);
	});

	it("kategori bersuara yang dihapus penuh dari array terdeteksi hilang", () => {
		const form = buildKategoriFormFromDetail(detail()).filter((k) => k.id !== "k-1");
		const hasil = hitungKandidatBersuaraDihapus(form, kategoriEdit, nama);
		expect(hasil).toEqual([
			{ pegawaiId: "u-1", nama: "Andi", kategoriLabel: "Bersuara", jumlahSuara: 3 },
		]);
	});

	it("kandidat tanpa suara yang dihapus tidak masuk hitungan", () => {
		const form = buildKategoriFormFromDetail(detail());
		form[0]!.kandidatIds = form[0]!.kandidatIds.filter((id) => id !== "u-9");
		expect(hitungKandidatBersuaraDihapus(form, kategoriEdit, nama)).toEqual([]);
	});
});

describe("suaraMapUntukKategori", () => {
	const kategoriEdit: VotingKategoriEditDTO[] = [
		{
			id: "k-1",
			label: "Bersuara",
			deskripsi: null,
			minPilih: 1,
			maxPilih: 1,
			urutan: 0,
			kandidat: [
				{ pegawaiId: "u-1", jumlahSuara: 3 },
				{ pegawaiId: "u-9", jumlahSuara: 0 },
			],
		},
	];

	it("hanya menyertakan kandidat dengan jumlahSuara > 0", () => {
		const map = suaraMapUntukKategori("k-1", kategoriEdit);
		expect(map).toEqual(new Map([["u-1", 3]]));
	});

	it("kategori tanpa kandidat bersuara menghasilkan map kosong", () => {
		expect(suaraMapUntukKategori("k-tak-ada", kategoriEdit)).toEqual(new Map());
		expect(suaraMapUntukKategori(undefined, kategoriEdit)).toEqual(new Map());
		expect(suaraMapUntukKategori("k-1", undefined)).toEqual(new Map());
	});
});

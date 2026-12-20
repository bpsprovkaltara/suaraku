import { describe, expect, it } from "bun:test";

import {
	kategoriTabAwal,
	kategoriTabBerikutnya,
	type KategoriTabRingkas,
} from "@/app/(app)/voting/[id]/voting-detail";

const kat = (id: string, pilihanSaya: string[] = []): KategoriTabRingkas => ({
	id,
	pilihanSaya,
});

describe("kategoriTabAwal", () => {
	it("list kosong mengembalikan string kosong", () => {
		expect(kategoriTabAwal([], "SELESAI")).toBe("");
		expect(kategoriTabAwal([], "BERLANGSUNG")).toBe("");
	});

	it("SELESAI selalu ke kategori pertama, bukan yang belum dipilih", () => {
		const kategori = [
			kat("a", ["x"]),
			kat("b"),
			kat("c"),
		];
		expect(kategoriTabAwal(kategori, "SELESAI")).toBe("a");
	});

	it("BERLANGSUNG memilih kategori pertama yang belum dipilih", () => {
		const kategori = [
			kat("a", ["x"]),
			kat("b"),
			kat("c"),
		];
		expect(kategoriTabAwal(kategori, "BERLANGSUNG")).toBe("b");
	});

	it("BERLANGSUNG fallback ke kategori pertama bila semua sudah dipilih", () => {
		const kategori = [
			kat("a", ["x"]),
			kat("b", ["y"]),
		];
		expect(kategoriTabAwal(kategori, "BERLANGSUNG")).toBe("a");
	});

	it("TERJADWAL mengikuti aturan sama dengan BERLANGSUNG", () => {
		const kategori = [
			kat("a", ["x"]),
			kat("b"),
		];
		expect(kategoriTabAwal(kategori, "TERJADWAL")).toBe("b");
	});

	it("kategori pertama yang belum dipilih dipakai walau banyak sudah terisi", () => {
		const kategori = [
			kat("a", ["x"]),
			kat("b", ["y"]),
			kat("c", ["z"]),
			kat("d"),
			kat("e"),
		];
		expect(kategoriTabAwal(kategori, "BERLANGSUNG")).toBe("d");
	});
});

describe("kategoriTabBerikutnya", () => {
	it("mengembalikan kategori belum-dipilih berikutnya, mengecualikan aktif", () => {
		const kategori = [
			kat("a", ["x"]),
			kat("b"),
			kat("c"),
		];
		expect(kategoriTabBerikutnya(kategori, "a")).toBe("b");
	});

	it("skip kategori yang sudah dipilih", () => {
		const kategori = [
			kat("a", ["x"]),
			kat("b", ["y"]),
			kat("c"),
		];
		expect(kategoriTabBerikutnya(kategori, "a")).toBe("c");
	});

	it("null bila tak ada lagi yang belum dipilih", () => {
		const kategori = [
			kat("a", ["x"]),
			kat("b", ["y"]),
		];
		expect(kategoriTabBerikutnya(kategori, "a")).toBeNull();
		expect(kategoriTabBerikutnya(kategori, "b")).toBeNull();
	});

	it("null bila satu-satunya belum-dipilih adalah kategori aktif sendiri", () => {
		const kategori = [
			kat("a"),
			kat("b", ["y"]),
		];
		expect(kategoriTabBerikutnya(kategori, "a")).toBeNull();
	});

	it("null untuk list kosong", () => {
		expect(kategoriTabBerikutnya([], "a")).toBeNull();
	});

	it("tidak mengecualikan kategori aktif bila aktif sudah dipilih tapi ada lain yang belum", () => {
		const kategori = [
			kat("a", ["x"]),
			kat("b"),
			kat("c"),
		];
		expect(kategoriTabBerikutnya(kategori, "b")).toBe("c");
	});
});
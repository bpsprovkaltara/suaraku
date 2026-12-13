import { describe, expect, it } from "bun:test";
import { nextUnvotedKategori } from "@/core/utils/voting-utils";

describe("nextUnvotedKategori", () => {
	const kategori = [
		{ id: "k1", pilihanSaya: ["c1"] },
		{ id: "k2", pilihanSaya: [] },
		{ id: "k3", pilihanSaya: ["c2", "c3"] },
		{ id: "k4", pilihanSaya: [] },
	];

	it("should return first unvoted after current", () => {
		expect(nextUnvotedKategori(kategori, "k1")).toBe("k2");
	});

	it("should skip already voted categories", () => {
		expect(nextUnvotedKategori(kategori, "k2")).toBe("k4");
	});

	it("should return null if no unvoted after current", () => {
		expect(nextUnvotedKategori(kategori, "k4")).toBeNull();
	});

	it("should return null if current not found", () => {
		expect(nextUnvotedKategori(kategori, "k99")).toBeNull();
	});

	it("should return null for empty array", () => {
		expect(nextUnvotedKategori([], "k1")).toBeNull();
	});

	it("should handle all already voted", () => {
		const allVoted = kategori.map((k) => ({ ...k, pilihanSaya: ["x"] }));
		expect(nextUnvotedKategori(allVoted, "k1")).toBeNull();
	});
});
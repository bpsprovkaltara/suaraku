import { describe, expect, it } from "bun:test";

import { filterKandidat, type PegawaiRingkas } from "@/app/(app)/voting/kandidat-picker";

const pegawai: PegawaiRingkas[] = [
  { id: "1", nama: "Budi Santoso", nipBps: "12345", unitKerja: "Statistik Sosial", jenisKelamin: "LAKI_LAKI" },
  { id: "2", nama: "Siti Aminah", nipBps: "67890", unitKerja: "Statistik Produksi", jenisKelamin: "PEREMPUAN" },
  { id: "3", nama: "Andi Wijaya", nipBps: "11111", unitKerja: "Statistik Sosial", jenisKelamin: "LAKI_LAKI" },
  { id: "4", nama: "Rina Marlina", nipBps: null, unitKerja: null, jenisKelamin: null },
];

describe("filterKandidat", () => {
  it("tanpa query dan filter jenis kelamin → semua pegawai", () => {
    expect(filterKandidat(pegawai, "", "")).toHaveLength(4);
  });

  it("filter jenisKelamin=LAKI_LAKI → hanya pegawai laki-laki", () => {
    const hasil = filterKandidat(pegawai, "", "LAKI_LAKI");
    expect(hasil.map((p) => p.id)).toEqual(["1", "3"]);
  });

  it("filter jenisKelamin=PEREMPUAN → hanya pegawai perempuan", () => {
    const hasil = filterKandidat(pegawai, "", "PEREMPUAN");
    expect(hasil.map((p) => p.id)).toEqual(["2"]);
  });

  it("pegawai dengan jenisKelamin null tidak pernah cocok filter spesifik", () => {
    const hasil = filterKandidat(pegawai, "", "LAKI_LAKI");
    expect(hasil.find((p) => p.id === "4")).toBeUndefined();
  });

  it("search query menyaring nama/NIP/unit kerja, case-insensitive", () => {
    expect(filterKandidat(pegawai, "budi", "").map((p) => p.id)).toEqual(["1"]);
    expect(filterKandidat(pegawai, "STATISTIK SOSIAL", "").map((p) => p.id)).toEqual(["1", "3"]);
  });

  it("kombinasi search + filter jenis kelamin bersifat AND", () => {
    const hasil = filterKandidat(pegawai, "statistik sosial", "LAKI_LAKI");
    expect(hasil.map((p) => p.id)).toEqual(["1", "3"]);

    const kosong = filterKandidat(pegawai, "statistik produksi", "LAKI_LAKI");
    expect(kosong).toHaveLength(0);
  });
});

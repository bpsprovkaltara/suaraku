import { describe, expect, it } from "bun:test";

import { isValid, type FormState } from "@/app/(app)/pengguna/user-form-drawer";

function baseState(overrides: Partial<FormState> = {}): FormState {
  return {
    nama: "Budi Santoso",
    username: "budi.santoso",
    password: "rahasia123",
    roles: ["PEGAWAI"],
    bidangId: "",
    nipBps: "12345",
    nip: "1234567890123456",
    inisial: "",
    unitKerja: "",
    nomorWa: "081234567890",
    jenisKelamin: "LAKI_LAKI",
    errorMsg: null,
    ...overrides,
  };
}

describe("UserFormDrawer isValid — jenisKelamin", () => {
  it("mode create: jenisKelamin kosong → tidak valid", () => {
    expect(isValid(baseState({ jenisKelamin: "" }), "create")).toBe(false);
  });

  it("mode create: jenisKelamin terisi (LAKI_LAKI/PEREMPUAN) → valid", () => {
    expect(isValid(baseState({ jenisKelamin: "LAKI_LAKI" }), "create")).toBe(true);
    expect(isValid(baseState({ jenisKelamin: "PEREMPUAN" }), "create")).toBe(true);
  });

  it("mode edit: jenisKelamin kosong (user lama belum diisi) → tetap valid", () => {
    expect(isValid(baseState({ jenisKelamin: "" }), "edit")).toBe(true);
  });

  it("mode edit: jenisKelamin terisi → valid", () => {
    expect(isValid(baseState({ jenisKelamin: "PEREMPUAN" }), "edit")).toBe(true);
  });
});

describe("UserFormDrawer isValid — profil milik Menara", () => {
  const tanpaNomor = baseState({ nomorWa: "", nipBps: "" });

  it("pegawai Menara tanpa nomor WhatsApp tetap bisa disimpan (mis. ganti peran)", () => {
    expect(isValid(tanpaNomor, "edit", true)).toBe(true);
    expect(isValid(tanpaNomor, "edit")).toBe(false);
  });

  it("kolom milik Suaraku tetap diperiksa", () => {
    expect(isValid(baseState({ roles: [] }), "edit", true)).toBe(false);
    expect(isValid(baseState({ roles: ["ADMIN"], bidangId: "" }), "edit", true)).toBe(false);
  });
});

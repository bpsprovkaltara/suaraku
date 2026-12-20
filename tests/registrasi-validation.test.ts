import { describe, expect, it } from "bun:test";

import { registrasiSchema } from "@/shared/validations/registrasi.validation";
import { assertSuccess } from "./helpers/assert-result";

const valid = {
  nama: "Budi Santoso",
  email: "budi.santoso@gmail.com",
  nomorWa: "081234567890",
  jenisKelamin: "LAKI_LAKI",
};

describe("registrasiSchema", () => {
  it("payload sah lolos", () => {
    expect(registrasiSchema.safeParse(valid).success).toBe(true);
  });

  it("nip dan nipBps bukan bagian schema — diabaikan walau dikirim (Finding 1)", () => {
    const res = registrasiSchema.safeParse({
      ...valid,
      nip: "199001012015011001",
      nipBps: "3401",
    });
    expect(res.success).toBe(true);
    assertSuccess(res);
    expect(res.data).not.toHaveProperty("nip");
    expect(res.data).not.toHaveProperty("nipBps");
  });

  it("nama kosong ditolak", () => {
    expect(registrasiSchema.safeParse({ ...valid, nama: "" }).success).toBe(false);
    expect(registrasiSchema.safeParse({ ...valid, nama: "   " }).success).toBe(false);
  });

  it("email kosong ditolak", () => {
    expect(registrasiSchema.safeParse({ ...valid, email: "" }).success).toBe(false);
  });

  it("email format tidak valid ditolak", () => {
    expect(registrasiSchema.safeParse({ ...valid, email: "bukan-email" }).success).toBe(false);
  });

  it("email dengan spasi di sekitarnya tetap lolos (di-trim)", () => {
    const res = registrasiSchema.safeParse({ ...valid, email: "  budi.santoso@gmail.com  " });
    expect(res.success).toBe(true);
    assertSuccess(res);
    expect(res.data.email).toBe("budi.santoso@gmail.com");
  });

  it("nomorWa kosong ditolak", () => {
    expect(registrasiSchema.safeParse({ ...valid, nomorWa: "" }).success).toBe(false);
  });

  it("nomorWa format tidak valid ditolak", () => {
    expect(registrasiSchema.safeParse({ ...valid, nomorWa: "abc123" }).success).toBe(false);
  });

  it("jenisKelamin omit → gagal (wajib)", () => {
    const { jenisKelamin: _omit, ...tanpaJenisKelamin } = valid;
    void _omit;
    expect(registrasiSchema.safeParse(tanpaJenisKelamin).success).toBe(false);
  });

  it("jenisKelamin nilai tidak dikenal → gagal", () => {
    expect(registrasiSchema.safeParse({ ...valid, jenisKelamin: "LAINNYA" }).success).toBe(false);
  });

  it("jenisKelamin LAKI_LAKI atau PEREMPUAN → ok", () => {
    expect(registrasiSchema.safeParse({ ...valid, jenisKelamin: "PEREMPUAN" }).success).toBe(true);
  });
});

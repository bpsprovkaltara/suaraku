import { describe, expect, it } from "vitest";

import { registrasiSchema } from "@/shared/validations/registrasi.validation";

const valid = {
  nama: "Budi Santoso",
  email: "budi.santoso@gmail.com",
  nomorWa: "081234567890",
  nip: undefined,
  nipBps: undefined,
};

describe("registrasiSchema", () => {
  it("payload sah lolos", () => {
    expect(registrasiSchema.safeParse(valid).success).toBe(true);
  });

  it("nip dan nipBps opsional, boleh diisi", () => {
    const res = registrasiSchema.safeParse({ ...valid, nip: "199001012015011001", nipBps: "3401" });
    expect(res.success).toBe(true);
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
    if (res.success) expect(res.data.email).toBe("budi.santoso@gmail.com");
  });

  it("nomorWa kosong ditolak", () => {
    expect(registrasiSchema.safeParse({ ...valid, nomorWa: "" }).success).toBe(false);
  });

  it("nomorWa format tidak valid ditolak", () => {
    expect(registrasiSchema.safeParse({ ...valid, nomorWa: "abc123" }).success).toBe(false);
  });
});

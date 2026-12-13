import { describe, it, expect } from "bun:test";

import {
  createAspirasiSchema,
  listAspirasiQuerySchema,
} from "@/shared/validations/aspirasi.validation";

// ---------------------------------------------------------------------------
// createAspirasiSchema
// ---------------------------------------------------------------------------

describe("createAspirasiSchema — validasi field", () => {
  const base = {
    judul: "Judul aspirasi yang cukup panjang",
    deskripsi: "Deskripsi aspirasi yang cukup panjang untuk lolos validasi.",
  };

  it("input valid minimal → ok", () => {
    expect(createAspirasiSchema.safeParse(base).success).toBe(true);
  });

  it("judul kurang dari 5 karakter → gagal", () => {
    expect(createAspirasiSchema.safeParse({ ...base, judul: "abcd" }).success).toBe(false);
  });

  it("deskripsi kurang dari 15 karakter → gagal", () => {
    expect(
      createAspirasiSchema.safeParse({ ...base, deskripsi: "terlalu pendek" }).success,
    ).toBe(false);
  });

  it("lokasi null → ok (nullish)", () => {
    expect(createAspirasiSchema.safeParse({ ...base, lokasi: null }).success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// listAspirasiQuerySchema — q/page/pageSize/sort/range
// ---------------------------------------------------------------------------

describe("listAspirasiQuerySchema — validasi field", () => {
  it("object kosong → ok (semua optional)", () => {
    expect(listAspirasiQuerySchema.safeParse({}).success).toBe(true);
  });

  it("q, page, pageSize valid → ok", () => {
    const res = listAspirasiQuerySchema.safeParse({ q: "banjir", page: "2", pageSize: "20" });
    expect(res.success).toBe(true);
  });

  // sort
  it("sort: 'terpopuler' → ok", () => {
    expect(listAspirasiQuerySchema.safeParse({ sort: "terpopuler" }).success).toBe(true);
  });

  it("sort: 'terbaru' → ok", () => {
    expect(listAspirasiQuerySchema.safeParse({ sort: "terbaru" }).success).toBe(true);
  });

  it("sort: nilai di luar enum → gagal", () => {
    expect(listAspirasiQuerySchema.safeParse({ sort: "terlama" }).success).toBe(false);
  });

  // range
  it("range: '7' → ok", () => {
    expect(listAspirasiQuerySchema.safeParse({ range: "7" }).success).toBe(true);
  });

  it("range: '30' → ok", () => {
    expect(listAspirasiQuerySchema.safeParse({ range: "30" }).success).toBe(true);
  });

  it("range: '90' → ok", () => {
    expect(listAspirasiQuerySchema.safeParse({ range: "90" }).success).toBe(true);
  });

  it("range: nilai di luar enum ('semua', dikonversi ke undefined di klien) → gagal", () => {
    expect(listAspirasiQuerySchema.safeParse({ range: "semua" }).success).toBe(false);
  });

  it("range: angka bukan string enum (mis. '14') → gagal", () => {
    expect(listAspirasiQuerySchema.safeParse({ range: "14" }).success).toBe(false);
  });
});

import { describe, it, expect } from "bun:test";

import { Kategori } from "@/core/entities/Kategori";
import { ValidationError } from "@/core/errors";
import { createKategoriSchema, updateKategoriSchema } from "@/shared/validations/kategori.validation";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function baseKategoriProps(overrides: Partial<Parameters<typeof Kategori.create>[0]> = {}) {
  return {
    id: "k-1",
    slug: "pengaduan-umum",
    label: "Pengaduan Umum",
    deskripsi: null,
    icon: null,
    aktif: true,
    slaJam: null,
    bidangId: "b-1",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Kategori entity — invariants
// ---------------------------------------------------------------------------

describe("Kategori entity — invariants", () => {
  it("create: sukses dengan props valid", () => {
    const kat = Kategori.create(baseKategoriProps());
    expect(kat.slug).toBe("pengaduan-umum");
    expect(kat.label).toBe("Pengaduan Umum");
    expect(kat.bidangId).toBe("b-1");
  });

  it("create: slug kosong → ValidationError", () => {
    expect(() => Kategori.create(baseKategoriProps({ slug: "" }))).toThrow(ValidationError);
  });

  it("create: slug hanya spasi → ValidationError", () => {
    expect(() => Kategori.create(baseKategoriProps({ slug: "   " }))).toThrow(ValidationError);
  });

  it("create: label kosong → ValidationError", () => {
    expect(() => Kategori.create(baseKategoriProps({ label: "" }))).toThrow(ValidationError);
  });

  it("create: label hanya spasi → ValidationError", () => {
    expect(() => Kategori.create(baseKategoriProps({ label: "   " }))).toThrow(ValidationError);
  });

  it("create: bidangId kosong → ValidationError", () => {
    expect(() => Kategori.create(baseKategoriProps({ bidangId: "" }))).toThrow(ValidationError);
  });

  it("create: bidangId hanya spasi → ValidationError", () => {
    expect(() => Kategori.create(baseKategoriProps({ bidangId: "   " }))).toThrow(ValidationError);
  });

  it("toJSON: mengembalikan semua props (tidak ada yang disembunyikan)", () => {
    const kat = Kategori.create(baseKategoriProps());
    const json = kat.toJSON();
    expect(json.slug).toBe("pengaduan-umum");
    expect(json.label).toBe("Pengaduan Umum");
    expect(json.bidangId).toBe("b-1");
    expect(json.aktif).toBe(true);
  });

  it("update: mengembalikan instance baru (immutable)", () => {
    const kat = Kategori.create(baseKategoriProps());
    const updated = kat.update({ label: "Label Baru" });
    expect(updated.label).toBe("Label Baru");
    expect(kat.label).toBe("Pengaduan Umum");
  });

  it("update: re-validasi — slug kosong setelah update → ValidationError", () => {
    const kat = Kategori.create(baseKategoriProps());
    expect(() => kat.update({ slug: "" })).toThrow(ValidationError);
  });

  it("update: re-validasi — bidangId kosong setelah update → ValidationError", () => {
    const kat = Kategori.create(baseKategoriProps());
    expect(() => kat.update({ bidangId: "" })).toThrow(ValidationError);
  });

  it("update: patch valid menghasilkan instance baru yang valid", () => {
    const kat = Kategori.create(baseKategoriProps());
    const updated = kat.update({ aktif: false, deskripsi: "Deskripsi baru" });
    expect(updated.aktif).toBe(false);
    expect(updated.deskripsi).toBe("Deskripsi baru");
  });
});

// ---------------------------------------------------------------------------
// createKategoriSchema — validasi per field
// ---------------------------------------------------------------------------

describe("createKategoriSchema — validasi field", () => {
  const base = {
    slug: "pengaduan-umum",
    label: "Pengaduan Umum",
    bidangId: "b-1",
  };

  it("input valid minimal → ok", () => {
    expect(createKategoriSchema.safeParse(base).success).toBe(true);
  });

  it("input valid lengkap → ok", () => {
    expect(
      createKategoriSchema.safeParse({
        ...base,
        deskripsi: "Deskripsi panjang",
        icon: "alert",
        aktif: true,
      }).success,
    ).toBe(true);
  });

  // slug
  it("slug: 1 karakter (kurang dari min2) → gagal", () => {
    expect(createKategoriSchema.safeParse({ ...base, slug: "a" }).success).toBe(false);
  });

  it("slug: tepat 2 karakter → ok", () => {
    expect(createKategoriSchema.safeParse({ ...base, slug: "ab" }).success).toBe(true);
  });

  it("slug: 40 karakter → ok", () => {
    expect(createKategoriSchema.safeParse({ ...base, slug: "a".repeat(40) }).success).toBe(true);
  });

  it("slug: 41 karakter → gagal (max40)", () => {
    expect(createKategoriSchema.safeParse({ ...base, slug: "a".repeat(41) }).success).toBe(false);
  });

  it("slug: regex — huruf kecil, angka, hubung → ok", () => {
    expect(createKategoriSchema.safeParse({ ...base, slug: "pengaduan-123" }).success).toBe(true);
  });

  it("slug: regex — huruf kapital → gagal", () => {
    expect(createKategoriSchema.safeParse({ ...base, slug: "Pengaduan" }).success).toBe(false);
  });

  it("slug: regex — spasi → gagal", () => {
    expect(createKategoriSchema.safeParse({ ...base, slug: "pengaduan umum" }).success).toBe(false);
  });

  it("slug: regex — underscore → gagal", () => {
    expect(createKategoriSchema.safeParse({ ...base, slug: "pengaduan_umum" }).success).toBe(false);
  });

  it("slug: di-trim dari string mentah", () => {
    const res = createKategoriSchema.safeParse({ ...base, slug: "  ab-ok  " });
    // after trim "ab-ok" is valid
    expect(res.success && res.data.slug).toBe("ab-ok");
  });

  // label
  it("label: kosong → gagal (min1)", () => {
    expect(createKategoriSchema.safeParse({ ...base, label: "" }).success).toBe(false);
  });

  it("label: 80 karakter → ok", () => {
    expect(createKategoriSchema.safeParse({ ...base, label: "x".repeat(80) }).success).toBe(true);
  });

  it("label: 81 karakter → gagal (max80)", () => {
    expect(createKategoriSchema.safeParse({ ...base, label: "x".repeat(81) }).success).toBe(false);
  });

  // deskripsi
  it("deskripsi: null → ok (nullish)", () => {
    expect(createKategoriSchema.safeParse({ ...base, deskripsi: null }).success).toBe(true);
  });

  it("deskripsi: 400 karakter → ok", () => {
    expect(
      createKategoriSchema.safeParse({ ...base, deskripsi: "d".repeat(400) }).success,
    ).toBe(true);
  });

  it("deskripsi: 401 karakter → gagal (max400)", () => {
    expect(
      createKategoriSchema.safeParse({ ...base, deskripsi: "d".repeat(401) }).success,
    ).toBe(false);
  });

  // icon
  it("icon: null → ok (nullish)", () => {
    expect(createKategoriSchema.safeParse({ ...base, icon: null }).success).toBe(true);
  });

  it("icon: 40 karakter → ok", () => {
    expect(createKategoriSchema.safeParse({ ...base, icon: "i".repeat(40) }).success).toBe(true);
  });

  it("icon: 41 karakter → gagal (max40)", () => {
    expect(createKategoriSchema.safeParse({ ...base, icon: "i".repeat(41) }).success).toBe(false);
  });

  // aktif
  it("aktif: omit → ok (optional)", () => {
    expect(createKategoriSchema.safeParse(base).success).toBe(true);
  });

  it("aktif: true → ok", () => {
    expect(createKategoriSchema.safeParse({ ...base, aktif: true }).success).toBe(true);
  });

  it("aktif: false → ok", () => {
    expect(createKategoriSchema.safeParse({ ...base, aktif: false }).success).toBe(true);
  });

  it("aktif: string 'true' → gagal (harus boolean literal)", () => {
    expect(createKategoriSchema.safeParse({ ...base, aktif: "true" }).success).toBe(false);
  });

  // bidangId
  it("bidangId: string kosong → gagal (min1)", () => {
    expect(createKategoriSchema.safeParse({ ...base, bidangId: "" }).success).toBe(false);
  });

  it("bidangId: non-empty → ok", () => {
    expect(createKategoriSchema.safeParse({ ...base, bidangId: "b-1" }).success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// updateKategoriSchema — partial dari createKategoriSchema
// ---------------------------------------------------------------------------

describe("updateKategoriSchema — semua field optional", () => {
  it("object kosong → ok", () => {
    expect(updateKategoriSchema.safeParse({}).success).toBe(true);
  });

  it("hanya slug → ok", () => {
    expect(updateKategoriSchema.safeParse({ slug: "baru-ok" }).success).toBe(true);
  });

  it("hanya label → ok", () => {
    expect(updateKategoriSchema.safeParse({ label: "Label Baru" }).success).toBe(true);
  });

  it("slug invalid (regex) → gagal", () => {
    expect(updateKategoriSchema.safeParse({ slug: "SLUG_INVALID" }).success).toBe(false);
  });

  it("label kosong → gagal (min1 tetap berlaku dari base schema)", () => {
    expect(updateKategoriSchema.safeParse({ label: "" }).success).toBe(false);
  });

  it("deskripsi lebih dari 400 karakter → gagal", () => {
    expect(updateKategoriSchema.safeParse({ deskripsi: "d".repeat(401) }).success).toBe(false);
  });

  it("aktif: boolean false → ok", () => {
    expect(updateKategoriSchema.safeParse({ aktif: false }).success).toBe(true);
  });
});

describe("Kategori — target SLA", () => {
  it("entity menerima null dan bilangan bulat 1–2160 jam", () => {
    expect(Kategori.create(baseKategoriProps({ slaJam: null })).slaJam).toBeNull();
    expect(Kategori.create(baseKategoriProps({ slaJam: 1 })).slaJam).toBe(1);
    expect(Kategori.create(baseKategoriProps({ slaJam: 2160 })).slaJam).toBe(2160);
  });

  it("entity menolak 0, negatif, pecahan, dan di atas 90 hari", () => {
    for (const slaJam of [0, -4, 1.5, 2161]) {
      expect(() => Kategori.create(baseKategoriProps({ slaJam }))).toThrow(ValidationError);
    }
  });

  it("update tanpa slaJam mempertahankan nilai lama", () => {
    const kat = Kategori.create(baseKategoriProps({ slaJam: 48 }));
    expect(kat.update({ label: "Label baru" }).slaJam).toBe(48);
  });

  it("schema: slaJam opsional, null untuk menghapus, harus bulat dalam rentang", () => {
    const base = { slug: "uji", label: "Uji", bidangId: "b-1" };
    expect(createKategoriSchema.safeParse(base).success).toBe(true);
    expect(createKategoriSchema.safeParse({ ...base, slaJam: 24 }).success).toBe(true);
    expect(updateKategoriSchema.safeParse({ slaJam: null }).success).toBe(true);
    expect(createKategoriSchema.safeParse({ ...base, slaJam: 0 }).success).toBe(false);
    expect(createKategoriSchema.safeParse({ ...base, slaJam: 2.5 }).success).toBe(false);
    expect(createKategoriSchema.safeParse({ ...base, slaJam: 2161 }).success).toBe(false);
    expect(createKategoriSchema.safeParse({ ...base, slaJam: "24" }).success).toBe(false);
  });
});

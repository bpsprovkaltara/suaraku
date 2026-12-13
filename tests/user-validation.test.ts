import { describe, it, expect } from "bun:test";

import { User } from "@/core/entities/User";
import { ValidationError } from "@/core/errors";
import { createUserSchema, updateUserSchema, userFilterSchema } from "@/shared/validations/user.validation";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function baseUserProps(overrides: Partial<Parameters<typeof User.create>[0]> = {}) {
  return {
    id: "u-1",
    nama: "Budi Santoso",
    nip: null,
    nipBps: null,
    username: "budi",
    passwordHash: "hash-abc",
    roles: ["PEGAWAI"] as const,
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa: null,
    aktif: true,
    bidangId: null,
    foto: null,
    menaraPegawaiId: null,
    email: null,
    jenisKelamin: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// User entity — invariants
// ---------------------------------------------------------------------------

describe("User entity — invariants", () => {
  it("create: sukses dengan props valid (PEGAWAI)", () => {
    const user = User.create(baseUserProps());
    expect(user.nama).toBe("Budi Santoso");
    expect(user.username).toBe("budi");
  });

  it("create: nama kosong → ValidationError", () => {
    expect(() => User.create(baseUserProps({ nama: "" }))).toThrow(ValidationError);
  });

  it("create: nama hanya spasi → ValidationError", () => {
    expect(() => User.create(baseUserProps({ nama: "   " }))).toThrow(ValidationError);
  });

  it("create: username kosong → ValidationError", () => {
    expect(() => User.create(baseUserProps({ username: "" }))).toThrow(ValidationError);
  });

  it("create: username hanya spasi → ValidationError", () => {
    expect(() => User.create(baseUserProps({ username: "  " }))).toThrow(ValidationError);
  });

  it("create: passwordHash kosong → ValidationError", () => {
    expect(() => User.create(baseUserProps({ passwordHash: "" }))).toThrow(ValidationError);
  });

  it("create: roles [] (kosong) → ValidationError", () => {
    expect(() =>
      User.create(baseUserProps({ roles: [] as unknown as ["PEGAWAI"] })),
    ).toThrow(ValidationError);
  });

  it("create: roles includes ADMIN tanpa bidangId → ValidationError", () => {
    expect(() =>
      User.create(baseUserProps({ roles: ["ADMIN"], bidangId: null })),
    ).toThrow(ValidationError);
  });

  it("create: roles includes ADMIN dengan bidangId → sukses", () => {
    const user = User.create(baseUserProps({ roles: ["ADMIN"], bidangId: "b-1" }));
    expect(user.role).toBe("ADMIN");
    expect(user.bidangId).toBe("b-1");
  });

  it("create: roles SUPERADMIN tanpa bidangId → sukses (global role)", () => {
    const user = User.create(baseUserProps({ roles: ["SUPERADMIN"], bidangId: null }));
    expect(user.role).toBe("SUPERADMIN");
  });

  it("create: roles PIMPINAN tanpa bidangId → sukses (global role)", () => {
    const user = User.create(baseUserProps({ roles: ["PIMPINAN"], bidangId: null }));
    expect(user.role).toBe("PIMPINAN");
  });

  it("create: multi-role PEGAWAI+SUPERADMIN → role getter returns SUPERADMIN (highest)", () => {
    const user = User.create(baseUserProps({ roles: ["PEGAWAI", "SUPERADMIN"], bidangId: null }));
    expect(user.role).toBe("SUPERADMIN");
    expect(user.roles).toEqual(["PEGAWAI", "SUPERADMIN"]);
  });

  it("toJSON: tidak membocorkan passwordHash", () => {
    const user = User.create(baseUserProps());
    const json = user.toJSON();
    expect("passwordHash" in json).toBe(false);
    expect(json.nama).toBe("Budi Santoso");
  });

  it("update: mengembalikan instance baru (immutable)", () => {
    const user = User.create(baseUserProps());
    const updated = user.update({ nama: "Candra" });
    expect(updated.nama).toBe("Candra");
    expect(user.nama).toBe("Budi Santoso");
  });

  it("deactivate: mengembalikan instance baru dengan aktif=false", () => {
    const user = User.create(baseUserProps());
    const deactivated = user.deactivate();
    expect(deactivated.aktif).toBe(false);
    expect(user.aktif).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// createUserSchema — validasi per field
// ---------------------------------------------------------------------------

describe("createUserSchema — validasi field", () => {
  const base = {
    nama: "Budi Santoso",
    username: "budi.123",
    password: "rahasia123",
    roles: ["PEGAWAI"],
    nip: "1234567890123456",
    nipBps: "12345",
    nomorWa: "081234567890",
    jenisKelamin: "LAKI_LAKI",
  };

  it("input valid → ok", () => {
    expect(createUserSchema.safeParse(base).success).toBe(true);
  });

  // nama
  it("nama: string kosong → gagal (min1)", () => {
    expect(createUserSchema.safeParse({ ...base, nama: "" }).success).toBe(false);
  });

  it("nama: 120 karakter → ok", () => {
    expect(createUserSchema.safeParse({ ...base, nama: "a".repeat(120) }).success).toBe(true);
  });

  it("nama: 121 karakter → gagal (max120)", () => {
    expect(createUserSchema.safeParse({ ...base, nama: "a".repeat(121) }).success).toBe(false);
  });

  it("nama: di-trim (spasi diizinkan di tengah)", () => {
    const res = createUserSchema.safeParse({ ...base, nama: "  Budi Santoso  " });
    expect(res.success && res.data.nama).toBe("Budi Santoso");
  });

  // nip — wajib
  it("nip: kosong/omit → gagal (wajib)", () => {
    expect(createUserSchema.safeParse({ ...base, nip: "" }).success).toBe(false);
    const { nip: _nip, ...tanpaNip } = base;
    void _nip;
    expect(createUserSchema.safeParse(tanpaNip).success).toBe(false);
  });

  it("nip: 40 karakter → ok", () => {
    expect(createUserSchema.safeParse({ ...base, nip: "9".repeat(40) }).success).toBe(true);
  });

  it("nip: 41 karakter → gagal (max40)", () => {
    expect(createUserSchema.safeParse({ ...base, nip: "9".repeat(41) }).success).toBe(false);
  });

  // nipBps — wajib
  it("nipBps: kosong/omit → gagal (wajib)", () => {
    expect(createUserSchema.safeParse({ ...base, nipBps: "" }).success).toBe(false);
    const { nipBps: _nipBps, ...tanpaNipBps } = base;
    void _nipBps;
    expect(createUserSchema.safeParse(tanpaNipBps).success).toBe(false);
  });

  // nomorWa — wajib + format
  it("nomorWa: kosong/omit → gagal (wajib)", () => {
    expect(createUserSchema.safeParse({ ...base, nomorWa: "" }).success).toBe(false);
    const { nomorWa: _wa, ...tanpaWa } = base;
    void _wa;
    expect(createUserSchema.safeParse(tanpaWa).success).toBe(false);
  });

  it("nomorWa: format salah → gagal", () => {
    expect(createUserSchema.safeParse({ ...base, nomorWa: "12-abc" }).success).toBe(false);
  });

  it("nomorWa: 62…/+62…/0… → ok", () => {
    for (const wa of ["081234567890", "6281234567890", "+6281234567890"]) {
      expect(createUserSchema.safeParse({ ...base, nomorWa: wa }).success).toBe(true);
    }
  });

  // username
  it("username: min3 — 2 karakter → gagal", () => {
    expect(createUserSchema.safeParse({ ...base, username: "ab" }).success).toBe(false);
  });

  it("username: tepat 3 karakter → ok", () => {
    expect(createUserSchema.safeParse({ ...base, username: "abc" }).success).toBe(true);
  });

  it("username: 40 karakter → ok", () => {
    expect(createUserSchema.safeParse({ ...base, username: "a".repeat(40) }).success).toBe(true);
  });

  it("username: 41 karakter → gagal (max40)", () => {
    expect(createUserSchema.safeParse({ ...base, username: "a".repeat(41) }).success).toBe(false);
  });

  it("username: regex — karakter valid (huruf, angka, titik, underscore, hubung)", () => {
    expect(createUserSchema.safeParse({ ...base, username: "budi.123_ok-x" }).success).toBe(true);
  });

  it("username: regex — spasi → gagal", () => {
    expect(createUserSchema.safeParse({ ...base, username: "budi santoso" }).success).toBe(false);
  });

  it("username: regex — @ → gagal", () => {
    expect(createUserSchema.safeParse({ ...base, username: "budi@santoso" }).success).toBe(false);
  });

  // password
  it("password: min8 — 7 karakter → gagal", () => {
    expect(createUserSchema.safeParse({ ...base, password: "1234567" }).success).toBe(false);
  });

  it("password: tepat 8 karakter → ok", () => {
    expect(createUserSchema.safeParse({ ...base, password: "12345678" }).success).toBe(true);
  });

  it("password: 72 karakter → ok", () => {
    expect(createUserSchema.safeParse({ ...base, password: "a".repeat(72) }).success).toBe(true);
  });

  it("password: 73 karakter → gagal (max72)", () => {
    expect(createUserSchema.safeParse({ ...base, password: "a".repeat(73) }).success).toBe(false);
  });

  // roles (array)
  it("roles: 4 nilai valid sebagai array 1-item", () => {
    for (const role of ["PEGAWAI", "ADMIN", "SUPERADMIN", "PIMPINAN"]) {
      expect(createUserSchema.safeParse({ ...base, roles: [role] }).success).toBe(true);
    }
  });

  it("roles: array kosong → gagal (min1)", () => {
    expect(createUserSchema.safeParse({ ...base, roles: [] }).success).toBe(false);
  });

  it("roles: nilai tidak dikenal → gagal", () => {
    expect(createUserSchema.safeParse({ ...base, roles: ["STAFF"] }).success).toBe(false);
  });

  it("roles: multi-role valid → ok", () => {
    expect(createUserSchema.safeParse({ ...base, roles: ["PEGAWAI", "SUPERADMIN"] }).success).toBe(true);
  });

  // inisial
  it("inisial: null → ok (nullish)", () => {
    expect(createUserSchema.safeParse({ ...base, inisial: null }).success).toBe(true);
  });

  it("inisial: 4 karakter → ok", () => {
    expect(createUserSchema.safeParse({ ...base, inisial: "ABCD" }).success).toBe(true);
  });

  it("inisial: 5 karakter → gagal (max4)", () => {
    expect(createUserSchema.safeParse({ ...base, inisial: "ABCDE" }).success).toBe(false);
  });

  // unitKerja
  it("unitKerja: null → ok (nullish)", () => {
    expect(createUserSchema.safeParse({ ...base, unitKerja: null }).success).toBe(true);
  });

  it("unitKerja: 120 karakter → ok", () => {
    expect(createUserSchema.safeParse({ ...base, unitKerja: "x".repeat(120) }).success).toBe(true);
  });

  it("unitKerja: 121 karakter → gagal (max120)", () => {
    expect(createUserSchema.safeParse({ ...base, unitKerja: "x".repeat(121) }).success).toBe(false);
  });

  // bidangId
  it("bidangId: null → ok (nullish)", () => {
    expect(createUserSchema.safeParse({ ...base, bidangId: null }).success).toBe(true);
  });

  it("bidangId: string kosong → gagal (min1)", () => {
    expect(createUserSchema.safeParse({ ...base, bidangId: "" }).success).toBe(false);
  });

  it("bidangId: non-empty string → ok", () => {
    expect(createUserSchema.safeParse({ ...base, bidangId: "b-1" }).success).toBe(true);
  });

  // jenisKelamin — wajib diisi saat create baru.
  it("jenisKelamin: omit → gagal (wajib)", () => {
    const { jenisKelamin: _omit, ...tanpaJenisKelamin } = base;
    void _omit;
    expect(createUserSchema.safeParse(tanpaJenisKelamin).success).toBe(false);
  });

  it("jenisKelamin: null → gagal (bukan nullish)", () => {
    expect(createUserSchema.safeParse({ ...base, jenisKelamin: null }).success).toBe(false);
  });

  it("jenisKelamin: nilai tidak dikenal → gagal", () => {
    expect(createUserSchema.safeParse({ ...base, jenisKelamin: "LAINNYA" }).success).toBe(false);
  });

  it("jenisKelamin: LAKI_LAKI atau PEREMPUAN → ok", () => {
    expect(createUserSchema.safeParse({ ...base, jenisKelamin: "LAKI_LAKI" }).success).toBe(true);
    expect(createUserSchema.safeParse({ ...base, jenisKelamin: "PEREMPUAN" }).success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// updateUserSchema — semua optional + aktif boolean
// ---------------------------------------------------------------------------

describe("updateUserSchema — validasi field", () => {
  it("object kosong → ok (semua optional)", () => {
    expect(updateUserSchema.safeParse({}).success).toBe(true);
  });

  it("aktif: boolean true → ok", () => {
    expect(updateUserSchema.safeParse({ aktif: true }).success).toBe(true);
  });

  it("aktif: boolean false → ok", () => {
    expect(updateUserSchema.safeParse({ aktif: false }).success).toBe(true);
  });

  it("aktif: string 'true' → gagal (harus boolean literal)", () => {
    expect(updateUserSchema.safeParse({ aktif: "true" }).success).toBe(false);
  });

  it("nama: opsional, jika diisi wajib min1", () => {
    expect(updateUserSchema.safeParse({ nama: "" }).success).toBe(false);
    expect(updateUserSchema.safeParse({ nama: "Ana" }).success).toBe(true);
  });

  it("password: opsional, jika diisi wajib min8", () => {
    expect(updateUserSchema.safeParse({ password: "short" }).success).toBe(false);
    expect(updateUserSchema.safeParse({ password: "12345678" }).success).toBe(true);
  });

  it("roles: opsional, jika diisi harus array dengan nilai valid", () => {
    expect(updateUserSchema.safeParse({ roles: ["INVALID"] }).success).toBe(false);
    expect(updateUserSchema.safeParse({ roles: ["ADMIN"] }).success).toBe(true);
    expect(updateUserSchema.safeParse({ roles: ["PEGAWAI", "SUPERADMIN"] }).success).toBe(true);
  });

  it("roles: array kosong → gagal (min1)", () => {
    expect(updateUserSchema.safeParse({ roles: [] }).success).toBe(false);
  });

  it("jenisKelamin: opsional, boleh diomit", () => {
    expect(updateUserSchema.safeParse({}).success).toBe(true);
  });

  it("jenisKelamin: null → ok (nullish, mis. user lama belum diisi)", () => {
    expect(updateUserSchema.safeParse({ jenisKelamin: null }).success).toBe(true);
  });

  it("jenisKelamin: nilai tidak dikenal → gagal", () => {
    expect(updateUserSchema.safeParse({ jenisKelamin: "LAINNYA" }).success).toBe(false);
  });

  it("jenisKelamin: LAKI_LAKI atau PEREMPUAN → ok", () => {
    expect(updateUserSchema.safeParse({ jenisKelamin: "LAKI_LAKI" }).success).toBe(true);
    expect(updateUserSchema.safeParse({ jenisKelamin: "PEREMPUAN" }).success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// userFilterSchema — coerce.boolean
// ---------------------------------------------------------------------------

describe("userFilterSchema — coerce.boolean dan opsional", () => {
  it("object kosong → ok", () => {
    expect(userFilterSchema.safeParse({}).success).toBe(true);
  });

  it("aktif: string 'true' → di-coerce ke true", () => {
    const res = userFilterSchema.safeParse({ aktif: "true" });
    expect(res.success && res.data.aktif).toBe(true);
  });

  it("aktif: string 'false' → di-coerce ke true (z.coerce.boolean perilaku JS Boolean())", () => {
    // z.coerce.boolean() uses Boolean("false") which is truthy in JS.
    // The route handler uses manual `aktif === "true"` comparison, not this schema.
    const res = userFilterSchema.safeParse({ aktif: "false" });
    expect(res.success && res.data.aktif).toBe(true);
  });

  it("role: nilai valid → ok", () => {
    expect(userFilterSchema.safeParse({ role: "SUPERADMIN" }).success).toBe(true);
  });

  it("search: string bebas → ok", () => {
    expect(userFilterSchema.safeParse({ search: "budi" }).success).toBe(true);
  });

  it("bidangId: string bebas → ok", () => {
    expect(userFilterSchema.safeParse({ bidangId: "b-2" }).success).toBe(true);
  });
});

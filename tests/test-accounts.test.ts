import { describe, expect, it } from "bun:test";
import { TEST_ACCOUNTS, TEST_PASSWORD, seedRefusalReason } from "../prisma/test-accounts";

describe("akun uji seragam", () => {
  it("satu akun per peran plus akun negatif, sandi TEST_PASSWORD", () => {
    expect(TEST_PASSWORD).toBe("Test1234!");
    expect(TEST_ACCOUNTS.map((a) => a.username)).toEqual([
      "superadmin",
      "admin",
      "pimpinan",
      "pegawai",
      "pegawai2",
      "nonaktif",
      "tanpaunit",
    ]);
    expect(TEST_ACCOUNTS.filter((a) => !a.aktif).map((a) => a.username)).toEqual(["nonaktif"]);
    expect(TEST_ACCOUNTS.find((a) => a.username === "tanpaunit")?.unitKerja).toBeNull();
    const pegawai = TEST_ACCOUNTS.filter((a) => a.username.startsWith("pegawai"));
    expect(new Set(pegawai.map((a) => a.unitKerja)).size).toBe(2);
    expect(new Set(TEST_ACCOUNTS.map((a) => a.nip)).size).toBe(TEST_ACCOUNTS.length);
    expect(TEST_ACCOUNTS.every((a) => a.nama.startsWith("Uji ") && /^0000\d{14}$/.test(a.nip))).toBe(true);
  });
});

describe("guard seed", () => {
  it.each([
    "postgresql://u@localhost:5432/suaraku",
    "postgresql://u@127.0.0.1:5432/suaraku_dev",
    "postgresql://u@[::1]:5432/suaraku_main_test",
  ])("mengizinkan DB dev/test lokal: %s", (url) => {
    expect(seedRefusalReason({ DATABASE_URL: url })).toBeNull();
  });

  it.each([
    [{ NODE_ENV: "production", DATABASE_URL: "postgresql://u@localhost:5432/suaraku" }, "NODE_ENV=production"],
    [{}, "DATABASE_URL kosong"],
    [{ DATABASE_URL: "bukan url" }, "tidak valid"],
    [{ DATABASE_URL: "postgresql://u@db:5432/suaraku" }, "bukan localhost"],
    [{ DATABASE_URL: "postgresql://u@localhost:5432/suaraku?host=prod.example.com" }, "bukan localhost"],
    [{ DATABASE_URL: "postgresql://u@localhost:5432/suaraku_prod" }, "suaraku_prod"],
  ])("menolak %j", (env, reason) => {
    expect(seedRefusalReason(env)).toContain(reason);
  });
});

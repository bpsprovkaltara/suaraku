import { describe, expect, test } from "bun:test";
import { BcryptPasswordHasher } from "@/infrastructure/auth/BcryptPasswordHasher";

// Dibuat dengan bcryptjs 3 (cost 10) sebelum migrasi ke Bun.password.
const fixtures = [
  ["Pegawai123!", "$2b$10$ojUz7l8OiiCg/JRemzp1AuVnAuDrksricjaPGcdzhGOPji/wxdh2q"],
  ["Pegawai123!", "$2a$10$ojUz7l8OiiCg/JRemzp1AuVnAuDrksricjaPGcdzhGOPji/wxdh2q"],
  ["kata sandi ünïcödé 🔐", "$2b$10$Yew5Hl2FSGqkzaoGjPtzJ.fuPy7yzCpkPQBEO33HCeiTxZwuddp0W"],
  ["a".repeat(80), "$2b$10$wLJjQXbIxNRT36b6vzK3nuGpL5JyY3G/VrSeb3/j9mOaBBJWEHmZS"],
] as const;

describe("BcryptPasswordHasher", () => {
  const hasher = new BcryptPasswordHasher(4);

  test.each(fixtures)("memverifikasi hash bcryptjs lama untuk %j", async (password, hash) => {
    await expect(hasher.verify(password, hash)).resolves.toBe(true);
    await expect(hasher.verify("salah", hash)).resolves.toBe(false);
  });

  test("hanya 72 byte pertama yang dihitung, seperti bcryptjs", async () => {
    const hash = fixtures[3][1];
    await expect(hasher.verify("a".repeat(72), hash)).resolves.toBe(true);
    await expect(hasher.verify("a".repeat(71), hash)).resolves.toBe(false);
  });

  test("hash baru berformat bcrypt dan terverifikasi", async () => {
    const hash = await hasher.hash("rahasia");
    expect(hash).toMatch(/^\$2[ab]\$04\$/);
    await expect(hasher.verify("rahasia", hash)).resolves.toBe(true);
  });
});

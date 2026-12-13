import { describe, it, expect } from "bun:test";

import { User } from "@/core/entities/User";
import type { IUserRepository, UpdateUserDTO } from "@/core/repositories/IUserRepository";
import type { IPasswordHasher } from "@/core/ports/IPasswordHasher";
import { ChangePassword } from "@/core/use-cases/users/ChangePassword";
import { isErr, isOk } from "@/shared-kernel/result";
import { assertErr } from "./helpers/assert-result";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeUser(overrides: Partial<Parameters<typeof User.create>[0]> = {}): User {
  return User.create({
    id: "u-1",
    nama: "Budi Santoso",
    nipBps: null,
    nip: null,
    username: "budi",
    passwordHash: "hashed:password123",
    roles: ["PEGAWAI"],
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
  });
}

// Fake hasher: hash = `hashed:${plain}`, verify = compares against that.
const fakeHasher: IPasswordHasher = {
  hash: async (plain) => `hashed:${plain}`,
  verify: async (plain, hash) => hash === `hashed:${plain}`,
};

type UserRepoOpts = {
  found?: User | null;
  onUpdate?: (id: string, data: UpdateUserDTO) => void;
};

function makeRepo(opts: UserRepoOpts = {}): IUserRepository {
  const found = opts.found !== undefined ? opts.found : makeUser();
  return {
    create: async () => {
      throw new Error("unused");
    },
    findById: async () => found ?? null,
    findByUsername: async () => null,
    findByEmail: async () => null,
    list: async () => [],
    update: async (id, data) => {
      opts.onUpdate?.(id, data);
      if (!found) throw new Error("not found in mock");
      const patch = Object.fromEntries(
        Object.entries(data).filter(([, v]) => v !== undefined),
      ) as Partial<Parameters<typeof found.update>[0]>;
      return found.update(patch);
    },
  };
}

function makeUseCase(opts: UserRepoOpts = {}) {
  return new ChangePassword(makeRepo(opts), fakeHasher);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("ChangePassword", () => {
  it("pengguna tidak ditemukan → NOT_FOUND", async () => {
    const uc = makeUseCase({ found: null });
    const res = await uc.execute("u-x", {
      currentPassword: "password123",
      newPassword: "newpassword1",
    });
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("kata sandi saat ini salah → VALIDATION", async () => {
    const uc = makeUseCase();
    const res = await uc.execute("u-1", {
      currentPassword: "wrongpassword",
      newPassword: "newpassword1",
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    assertErr(res);
    expect(res.error.message).toContain("saat ini salah");
  });

  it("kata sandi baru kurang dari 8 karakter → VALIDATION", async () => {
    const uc = makeUseCase();
    // currentPassword matches hash "hashed:password123"
    const res = await uc.execute("u-1", {
      currentPassword: "password123",
      newPassword: "abc123",
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    assertErr(res);
    expect(res.error.message).toContain("minimal 8 karakter");
  });

  it("kata sandi baru sama dengan yang lama → VALIDATION", async () => {
    const uc = makeUseCase();
    const res = await uc.execute("u-1", {
      currentPassword: "password123",
      newPassword: "password123",
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    assertErr(res);
    expect(res.error.message).toContain("harus berbeda");
  });

  it("berhasil → repo.update dipanggil dengan hash baru dan mustChangePassword:false", async () => {
    let capturedId = "";
    let capturedData: UpdateUserDTO | null = null;

    const uc = makeUseCase({
      onUpdate: (id, data) => {
        capturedId = id;
        capturedData = data;
      },
    });

    const res = await uc.execute("u-1", {
      currentPassword: "password123",
      newPassword: "newpassword1",
    });

    expect(isOk(res)).toBe(true);
    expect(capturedId).toBe("u-1");
    expect(capturedData).not.toBeNull();
    expect(capturedData!.passwordHash).toBe("hashed:newpassword1");
    expect(capturedData!.mustChangePassword).toBe(false);
  });
});

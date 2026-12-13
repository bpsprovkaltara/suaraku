import { describe, it, expect } from "bun:test";

import type { Bidang } from "@/core/entities/Bidang";
import { User } from "@/core/entities/User";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { IUserRepository, UpdateUserDTO } from "@/core/repositories/IUserRepository";
import type { IPasswordHasher } from "@/core/ports/IPasswordHasher";
import { DeactivateUser } from "@/core/use-cases/users/DeactivateUser";
import { GetUser } from "@/core/use-cases/users/GetUser";
import { ListUsers } from "@/core/use-cases/users/ListUsers";
import { UpdateUser, type UpdateUserInput } from "@/core/use-cases/users/UpdateUser";
import { isErr, isOk } from "@/shared-kernel/result";
import { assertOk } from "./helpers/assert-result";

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
    passwordHash: "hash-x",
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

function makeSuperAdmin(overrides: Partial<Parameters<typeof User.create>[0]> = {}): User {
  return makeUser({ id: "sa-1", roles: ["SUPERADMIN"], ...overrides });
}

// ---------------------------------------------------------------------------
// Repo + hasher mocks
// ---------------------------------------------------------------------------

type UserRepoOpts = {
  found?: User | null;
  // list() returns based on listReturn (for last-SUPERADMIN checks)
  listReturn?: User[];
  updateReturn?: User;
};

function makeUserRepo(opts: UserRepoOpts = {}): IUserRepository {
  const found = opts.found !== undefined ? opts.found : makeUser();
  return {
    create: async () => {
      throw new Error("unused");
    },
    findById: async () => found ?? null,
    findByUsername: async () => null,
    findByEmail: async () => null,
    list: async () => opts.listReturn ?? [],
    update: async (_id: string, data: UpdateUserDTO) => {
      if (!found) throw new Error("not found in mock");
      // Filter out undefined values so User.update() only sees explicit patches
      const patch = Object.fromEntries(
        Object.entries(data).filter(([, v]) => v !== undefined),
      ) as Partial<Parameters<typeof found.update>[0]>;
      return found.update(patch);
    },
  };
}

const mockHasher: IPasswordHasher = {
  hash: async (plain) => `hashed:${plain}`,
  verify: async () => true,
};

function makeBidangRepo(bidangExists = true): IBidangRepository {
  return {
    create: async () => {
      throw new Error("unused");
    },
    findById: async () => (bidangExists ? ({} as Bidang) : null),
    findBySlug: async () => null,
    list: async () => [],
    update: async () => {
      throw new Error("unused");
    },
    delete: async () => {
      throw new Error("unused");
    },
  };
}

// ---------------------------------------------------------------------------
// UpdateUser
// ---------------------------------------------------------------------------

describe("UpdateUser", () => {
  function makeUseCase(opts: UserRepoOpts & { bidangExists?: boolean } = {}) {
    const repo = makeUserRepo(opts);
    const bidangRepo = makeBidangRepo(opts.bidangExists !== false);
    return new UpdateUser(repo, mockHasher, bidangRepo);
  }

  it("pengguna tidak ditemukan → NOT_FOUND", async () => {
    const uc = makeUseCase({ found: null });
    const res = await uc.execute("u-x", { nama: "Ana" });
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("aktor menurunkan peran SUPERADMIN sendiri → VALIDATION", async () => {
    const user = makeSuperAdmin({ id: "sa-1" });
    const uc = makeUseCase({ found: user });
    const res = await uc.execute("sa-1", { roles: ["PEGAWAI"] }, "sa-1");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("aktor menonaktifkan akun sendiri → VALIDATION", async () => {
    const user = makeUser({ id: "u-1" });
    const uc = makeUseCase({ found: user, listReturn: [user] });
    const res = await uc.execute("u-1", { aktif: false }, "u-1");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("menonaktifkan SUPERADMIN terakhir → VALIDATION", async () => {
    const user = makeSuperAdmin({ id: "sa-1" });
    // list SUPERADMIN aktif → hanya satu
    const uc = makeUseCase({ found: user, listReturn: [user] });
    const res = await uc.execute("sa-1", { aktif: false }, "admin-lain");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("menonaktifkan SUPERADMIN ketika masih ada SA lain → sukses", async () => {
    const user = makeSuperAdmin({ id: "sa-1" });
    const otherSa = makeSuperAdmin({ id: "sa-2", username: "sa2" });
    const uc = makeUseCase({ found: user, listReturn: [user, otherSa] });
    const res = await uc.execute("sa-1", { aktif: false }, "admin-lain");
    expect(isOk(res)).toBe(true);
  });

  it("mengubah roles ke SUPERADMIN lain tanpa bidangId → sukses (tidak butuh bidang)", async () => {
    const user = makeUser({ id: "u-1", roles: ["PEGAWAI"] });
    const uc = makeUseCase({ found: user });
    const res = await uc.execute("u-1", { roles: ["SUPERADMIN"] });
    expect(isOk(res)).toBe(true);
  });

  it("roles → ADMIN tanpa bidangId → VALIDATION", async () => {
    const user = makeUser({ id: "u-1", roles: ["PEGAWAI"] });
    const uc = makeUseCase({ found: user });
    const res = await uc.execute("u-1", { roles: ["ADMIN"], bidangId: null });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("roles → ADMIN dengan bidang tidak ditemukan → NOT_FOUND", async () => {
    const user = makeUser({ id: "u-1", roles: ["PEGAWAI"] });
    const uc = makeUseCase({ found: user, bidangExists: false });
    const res = await uc.execute("u-1", { roles: ["ADMIN"], bidangId: "b-x" });
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("roles → ADMIN dengan bidang valid → sukses", async () => {
    const user = makeUser({ id: "u-1", roles: ["PEGAWAI"] });
    const uc = makeUseCase({ found: user, bidangExists: true });
    const res = await uc.execute("u-1", { roles: ["ADMIN"], bidangId: "b-1" });
    expect(isOk(res)).toBe(true);
  });

  it("password < 8 karakter → VALIDATION", async () => {
    const uc = makeUseCase();
    const res = await uc.execute("u-1", { password: "abc123" } as UpdateUserInput);
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("password valid → di-hash dengan hasher", async () => {
    let capturedHash = "";
    const repo: IUserRepository = {
      ...makeUserRepo(),
      update: async (_id, data) => {
        capturedHash = data.passwordHash ?? "";
        return makeUser({ passwordHash: capturedHash });
      },
    };
    const uc = new UpdateUser(repo, mockHasher, makeBidangRepo());
    const res = await uc.execute("u-1", { password: "newpassword8" });
    expect(isOk(res)).toBe(true);
    expect(capturedHash).toBe("hashed:newpassword8");
  });

  it("patch nama valid → sukses", async () => {
    const uc = makeUseCase();
    const res = await uc.execute("u-1", { nama: "Candra Dewi" });
    expect(isOk(res)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// DeactivateUser
// ---------------------------------------------------------------------------

describe("DeactivateUser", () => {
  it("pengguna tidak ditemukan → NOT_FOUND", async () => {
    const uc = new DeactivateUser(makeUserRepo({ found: null }));
    const res = await uc.execute("u-x");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("aktor menonaktifkan diri sendiri → VALIDATION", async () => {
    const user = makeUser({ id: "u-1" });
    const uc = new DeactivateUser(makeUserRepo({ found: user }));
    const res = await uc.execute("u-1", "u-1");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("menonaktifkan SUPERADMIN terakhir → VALIDATION", async () => {
    const user = makeSuperAdmin({ id: "sa-1" });
    const uc = new DeactivateUser(makeUserRepo({ found: user, listReturn: [user] }));
    const res = await uc.execute("sa-1", "admin-lain");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("menonaktifkan SUPERADMIN dengan SA lain → sukses (aktif=false)", async () => {
    const user = makeSuperAdmin({ id: "sa-1" });
    const otherSa = makeSuperAdmin({ id: "sa-2", username: "sa2" });
    const uc = new DeactivateUser(makeUserRepo({ found: user, listReturn: [user, otherSa] }));
    const res = await uc.execute("sa-1", "admin-lain");
    expect(isOk(res)).toBe(true);
    assertOk(res);
    // deactivate() sets aktif=false
    expect(res.value.aktif).toBe(false);
  });

  it("happy path PEGAWAI → sukses (aktif=false)", async () => {
    const user = makeUser({ id: "u-1", roles: ["PEGAWAI"] });
    const uc = new DeactivateUser(makeUserRepo({ found: user }));
    const res = await uc.execute("u-1", "admin-x");
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.aktif).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// GetUser
// ---------------------------------------------------------------------------

describe("GetUser", () => {
  it("pengguna tidak ditemukan → NOT_FOUND", async () => {
    const uc = new GetUser(makeUserRepo({ found: null }));
    const res = await uc.execute("u-x");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("pengguna ditemukan → ok dengan data user", async () => {
    const user = makeUser({ id: "u-1", nama: "Dewi" });
    const uc = new GetUser(makeUserRepo({ found: user }));
    const res = await uc.execute("u-1");
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.nama).toBe("Dewi");
    expect(res.value.id).toBe("u-1");
  });
});

// ---------------------------------------------------------------------------
// ListUsers
// ---------------------------------------------------------------------------

describe("ListUsers", () => {
  it("selalu ok (tanpa filter)", async () => {
    const uc = new ListUsers(makeUserRepo({ listReturn: [] }));
    const res = await uc.execute();
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toEqual([]);
  });

  it("meneruskan filter ke repo", async () => {
    let capturedFilter = undefined as Parameters<IUserRepository["list"]>[0];
    const repo: IUserRepository = {
      ...makeUserRepo(),
      list: async (filter) => {
        capturedFilter = filter;
        return [];
      },
    };
    const uc = new ListUsers(repo);
    await uc.execute({ role: "ADMIN", aktif: true });
    expect(capturedFilter).toEqual({ role: "ADMIN", aktif: true });
  });

  it("mengembalikan daftar pengguna yang ada", async () => {
    const users = [makeUser({ id: "u-1" }), makeUser({ id: "u-2", username: "ana" })];
    const uc = new ListUsers(makeUserRepo({ listReturn: users }));
    const res = await uc.execute();
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toHaveLength(2);
  });
});

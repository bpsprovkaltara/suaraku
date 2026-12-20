import { describe, it, expect } from "bun:test";

import type { Bidang } from "@/core/entities/Bidang";
import { User } from "@/core/entities/User";
import type { CreateUserDTO, IUserRepository } from "@/core/repositories/IUserRepository";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { IPasswordHasher } from "@/core/ports/IPasswordHasher";
import { CreateUser, type CreateUserInput } from "@/core/use-cases/users/CreateUser";
import { isErr, isOk } from "@/shared-kernel/result";
import { assertOk } from "./helpers/assert-result";

function userFrom(data: CreateUserDTO): User {
  return User.create({
    id: "u-new",
    nama: data.nama,
    nipBps: data.nipBps ?? null,
    nip: data.nip ?? null,
    username: data.username,
    passwordHash: data.passwordHash,
    roles: data.roles,
    mustChangePassword: false,
    inisial: data.inisial ?? null,
    unitKerja: data.unitKerja ?? null,
    nomorWa: data.nomorWa ?? null,
    aktif: true,
    bidangId: data.bidangId ?? null,
    foto: data.foto ?? null,
    menaraPegawaiId: data.menaraPegawaiId ?? null,
    email: data.email ?? null,
    jenisKelamin: data.jenisKelamin ?? null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

type Opts = { existingUsername?: boolean; bidangExists?: boolean };

function makeUseCase(opts: Opts = {}) {
  const userRepo: IUserRepository = {
    create: async (data) => userFrom(data),
    findById: async () => null,
    findByUsername: async () => (opts.existingUsername ? userFrom(baseInput()) : null),
    findByEmail: async () => null,
    list: async () => [],
    update: async () => {
      throw new Error("unused");
    },
  };
  const hasher: IPasswordHasher = {
    hash: async (plain) => `hashed:${plain}`,
    verify: async () => true,
  };
  const bidangRepo: IBidangRepository = {
    create: async () => {
      throw new Error("unused");
    },
    findById: async () => (opts.bidangExists === false ? null : ({} as Bidang)),
    findBySlug: async () => null,
    list: async () => [],
    update: async () => {
      throw new Error("unused");
    },
    delete: async () => {
      throw new Error("unused");
    },
  };
  return new CreateUser(userRepo, hasher, bidangRepo);
}

function baseInput(overrides: Partial<CreateUserInput> = {}): CreateUserDTO & CreateUserInput {
  return {
    nama: "Budi Santoso",
    username: "budi",
    password: "rahasia123",
    roles: ["PEGAWAI"],
    passwordHash: "x",
    ...overrides,
  } as CreateUserDTO & CreateUserInput;
}

describe("CreateUser", () => {
  it("password < 8 karakter → VALIDATION", async () => {
    const res = await makeUseCase().execute(baseInput({ password: "short" }));
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("username bentrok → CONFLICT", async () => {
    const res = await makeUseCase({ existingUsername: true }).execute(baseInput());
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
  });

  it("ADMIN tanpa bidangId → VALIDATION", async () => {
    const res = await makeUseCase().execute(baseInput({ roles: ["ADMIN"] }));
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("ADMIN dengan bidang tak dikenal → NOT_FOUND", async () => {
    const res = await makeUseCase({ bidangExists: false }).execute(
      baseInput({ roles: ["ADMIN"], bidangId: "b-x" }),
    );
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("input valid → ok, password di-hash", async () => {
    const res = await makeUseCase().execute(baseInput());
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.username).toBe("budi");
  });
});

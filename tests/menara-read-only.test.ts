import { describe, expect, it } from "vitest";

import { User } from "@/core/entities/User";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { IUserRepository, UpdateUserDTO } from "@/core/repositories/IUserRepository";
import type { IPasswordHasher } from "@/core/services/IPasswordHasher";
import { UpdateUser } from "@/core/use-cases/users/UpdateUser";
import { isMenaraReadOnly } from "@/shared/config/menara-feature";
import { isErr, isOk } from "@/shared-kernel/result";

function makeUser(overrides: Partial<Parameters<typeof User.create>[0]> = {}): User {
  return User.create({
    id: "u-1",
    nama: "Fachri Lazuardi",
    nipBps: null,
    nip: null,
    username: "fachri.lazuardi",
    passwordHash: "hash-x",
    roles: ["PEGAWAI"],
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa: null,
    foto: null,
    aktif: true,
    bidangId: null,
    menaraPegawaiId: null,
    email: null,
    jenisKelamin: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });
}

function makeUseCase(current: User, readOnly: boolean) {
  let tersimpan: UpdateUserDTO | null = null;
  const repo: IUserRepository = {
    create: async () => current,
    findById: async () => current,
    findByUsername: async () => null,
    findByEmail: async () => null,
    list: async () => [current],
    update: async (_id, data) => {
      tersimpan = data;
      return current;
    },
  };
  const hasher: IPasswordHasher = { hash: async (v) => `h:${v}`, verify: async () => true };
  const bidangRepo = { findById: async () => null, list: async () => [] } as unknown as IBidangRepository;
  return {
    useCase: new UpdateUser(repo, hasher, bidangRepo, () => readOnly),
    tersimpan: () => tersimpan,
  };
}

describe("isMenaraReadOnly", () => {
  it("hanya literal true yang mengaktifkan", () => {
    expect(isMenaraReadOnly(undefined)).toBe(false);
    expect(isMenaraReadOnly("false")).toBe(false);
    expect(isMenaraReadOnly("TRUE")).toBe(false);
    expect(isMenaraReadOnly("1")).toBe(false);
    expect(isMenaraReadOnly("true")).toBe(true);
  });
});

describe("UpdateUser dengan MENARA_READ_ONLY aktif", () => {
  it.each(["nama", "nip", "nipBps", "unitKerja", "nomorWa", "foto"] as const)(
    "menolak perubahan %s pada user tertaut",
    async (field) => {
      const { useCase } = makeUseCase(makeUser({ menaraPegawaiId: "m-1" }), true);
      const hasil = await useCase.execute("u-1", { [field]: "apa pun" });
      expect(isErr(hasil)).toBe(true);
      if (!isErr(hasil)) return;
      expect(hasil.error.code).toBe("VALIDATION");
    },
  );

  it("mengizinkan perubahan field milik Suaraku pada user tertaut", async () => {
    const { useCase, tersimpan } = makeUseCase(makeUser({ menaraPegawaiId: "m-1" }), true);
    // roles + bidangId adalah milik Suaraku (bukan Menara); "ADMIN" sengaja
    // dihindari di sini karena punya invariant terpisah ("wajib bidangId") yang
    // tidak relevan dengan guard read-only yang diuji.
    const hasil = await useCase.execute("u-1", { roles: ["PEGAWAI", "PIMPINAN"], bidangId: null });
    expect(isOk(hasil)).toBe(true);
    expect(tersimpan()).not.toBeNull();
  });

  it("mengizinkan perubahan jenisKelamin pada user tertaut — Menara tak menyediakan atribut ini", async () => {
    const { useCase, tersimpan } = makeUseCase(makeUser({ menaraPegawaiId: "m-1" }), true);
    const hasil = await useCase.execute("u-1", { jenisKelamin: "PEREMPUAN" });
    expect(isOk(hasil)).toBe(true);
    expect(tersimpan()).toMatchObject({ jenisKelamin: "PEREMPUAN" });
  });

  it("tidak memengaruhi user yang tidak tertaut", async () => {
    const { useCase } = makeUseCase(makeUser({ menaraPegawaiId: null }), true);
    expect(isOk(await useCase.execute("u-1", { nama: "Nama Baru" }))).toBe(true);
  });

  it("tidak memengaruhi apa pun saat flag mati", async () => {
    const { useCase } = makeUseCase(makeUser({ menaraPegawaiId: "m-1" }), false);
    expect(isOk(await useCase.execute("u-1", { nama: "Nama Baru" }))).toBe(true);
  });

  it("tautan menaraPegawaiId tak bisa ditulis lewat UpdateUser sama sekali", async () => {
    const { useCase, tersimpan } = makeUseCase(makeUser({ menaraPegawaiId: null }), true);
    await useCase.execute("u-1", { menaraPegawaiId: "m-palsu" } as never);
    expect(tersimpan()).not.toHaveProperty("menaraPegawaiId");
  });

  it("username tak bisa ditulis lewat UpdateUser sama sekali", async () => {
    const { useCase, tersimpan } = makeUseCase(makeUser({ menaraPegawaiId: "m-1" }), true);
    await useCase.execute("u-1", { username: "curian" } as never);
    expect(tersimpan()).not.toHaveProperty("username");
  });
});

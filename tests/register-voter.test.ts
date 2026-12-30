import { describe, expect, it } from "bun:test";

import type { Role } from "@/core/entities/enums";
import { User } from "@/core/entities/User";
import type { CreateUserDTO, IUserRepository, UpdateUserDTO } from "@/core/repositories/IUserRepository";
import type { IPasswordHasher } from "@/core/ports/IPasswordHasher";
import type { VotingShareSummary } from "@/core/repositories/IVotingRepository";
import { RegisterVoter, type RegisterVoterInput } from "@/core/use-cases/users/RegisterVoter";
import { isErr, isOk } from "@/shared-kernel/result";

function userFrom(overrides: Partial<Parameters<typeof User.create>[0]> = {}): User {
  return User.create({
    id: "u-1",
    nama: "Existing User",
    nipBps: null,
    nip: null,
    username: "existing",
    passwordHash: "hash",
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

const SEKARANG = new Date("2026-08-15T00:00:00Z");

function votingTerbuka(overrides: Partial<VotingShareSummary> = {}): VotingShareSummary {
  return {
    id: "v-1",
    judul: "Pegawai Teladan",
    deskripsi: null,
    mulaiPada: new Date("2026-08-01T00:00:00Z"),
    berakhirPada: new Date("2026-08-31T00:00:00Z"),
    ditutupPaksaPada: null,
    jumlahKategori: 2,
    ...overrides,
  };
}

type Opts = {
  byEmail?: User | null;
  byUsername?: User | null;
  voting?: VotingShareSummary | null;
};

function makeUseCase(opts: Opts = {}) {
  const createCalls: CreateUserDTO[] = [];
  const updateCalls: Array<{ id: string; data: UpdateUserDTO }> = [];

  const repo: IUserRepository = {
    create: async (data) => {
      createCalls.push(data);
      return userFrom({
        id: "u-new",
        nama: data.nama,
        username: data.username,
        email: data.email ?? null,
        roles: data.roles,
      });
    },
    findById: async () => null,
    findByUsername: async () => opts.byUsername ?? null,
    findByEmail: async () => opts.byEmail ?? null,
    list: async () => [],
    update: async (id, data) => {
      updateCalls.push({ id, data });
      return userFrom({ id, nama: data.nama ?? "Existing User" });
    },
  };
  const hasher: IPasswordHasher = {
    hash: async (plain) => `hashed:${plain}`,
    verify: async () => true,
  };
  const tokenDicari: string[] = [];
  const votingRepo = {
    findByShareToken: async (token: string) => {
      tokenDicari.push(token);
      return opts.voting === undefined ? votingTerbuka() : opts.voting;
    },
  };
  return {
    useCase: new RegisterVoter(repo, hasher, votingRepo, () => SEKARANG),
    createCalls,
    updateCalls,
    tokenDicari,
  };
}

function baseInput(overrides: Partial<RegisterVoterInput> = {}): RegisterVoterInput {
  return {
    shareToken: "abc234defg",
    nama: "Budi Santoso",
    email: "budi.santoso@gmail.com",
    nomorWa: "081234567890",
    jenisKelamin: "LAKI_LAKI",
    ...overrides,
  };
}

describe("RegisterVoter", () => {
  it("email baru → akun PEGAWAI baru dibuat, username diturunkan dari email", async () => {
    const { useCase, createCalls } = makeUseCase();
    const res = await useCase.execute(baseInput());
    expect(isOk(res)).toBe(true);
    if (!isOk(res)) return;
    expect(res.value.username).toBe("budi.santoso");
    expect(res.value.password).toBeTruthy();
    expect(createCalls).toHaveLength(1);
    expect(createCalls[0]).toMatchObject({
      username: "budi.santoso",
      email: "budi.santoso@gmail.com",
      roles: ["PEGAWAI"],
      jenisKelamin: "LAKI_LAKI",
      menaraPegawaiId: null,
      mustChangePassword: false,
    });
    // Regresi Finding 1: nip/nipBps tak pernah diteruskan dari input pendaftar.
    expect(createCalls[0].nip).toBeUndefined();
    expect(createCalls[0].nipBps).toBeUndefined();
  });

  // Regresi ambil alih akun: /daftar publik dan email tidak diverifikasi, jadi
  // tahu email saja tidak boleh memberi sesi atau mengganti password akun lama.
  it.each([
    ["hasil pendaftaran mandiri", ["PEGAWAI"]],
    ["admin lokal", ["PEGAWAI", "ADMIN"]],
    ["superadmin lokal", ["SUPERADMIN"]],
  ] as Array<[string, Role[]]>)(
    "email cocok akun aktif tanpa tautan Menara (%s) → CONFLICT, tidak menyentuh data",
    async (_label, roles) => {
      const existing = userFrom({
        id: "u-old",
        username: "budi.lama",
        email: "budi.santoso@gmail.com",
        menaraPegawaiId: null,
        roles,
        bidangId: roles.includes("ADMIN") ? "b-1" : null,
      });
      const { useCase, createCalls, updateCalls } = makeUseCase({ byEmail: existing });
      const res = await useCase.execute(baseInput());
      expect(isErr(res) && res.error.code).toBe("CONFLICT");
      expect(createCalls).toHaveLength(0);
      expect(updateCalls).toHaveLength(0);
    },
  );

  it("email cocok akun dinonaktifkan → CONFLICT, tidak menyentuh data (Finding 4)", async () => {
    const existing = userFrom({
      id: "u-nonaktif",
      username: "budi.nonaktif",
      email: "budi.santoso@gmail.com",
      menaraPegawaiId: null,
      aktif: false,
    });
    const { useCase, createCalls, updateCalls } = makeUseCase({ byEmail: existing });
    const res = await useCase.execute(baseInput());
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
    expect(createCalls).toHaveLength(0);
    expect(updateCalls).toHaveLength(0);
  });

  it("email cocok akun pegawai tetap (menaraPegawaiId terisi) → CONFLICT, tidak menyentuh data", async () => {
    const existing = userFrom({
      id: "u-tetap",
      username: "budi.tetap",
      email: "budi.santoso@gmail.com",
      menaraPegawaiId: "m-1",
    });
    const { useCase, createCalls, updateCalls } = makeUseCase({ byEmail: existing });
    const res = await useCase.execute(baseInput());
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
    expect(createCalls).toHaveLength(0);
    expect(updateCalls).toHaveLength(0);
  });

  it("username hasil turunan sudah dipakai user lain → CONFLICT", async () => {
    const clash = userFrom({ id: "u-clash", username: "budi.santoso" });
    const { useCase, createCalls } = makeUseCase({ byUsername: clash });
    const res = await useCase.execute(baseInput());
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
    expect(createCalls).toHaveLength(0);
  });

  it("local-part email tak layak jadi username (mis. mengandung '+') → VALIDATION", async () => {
    const { useCase, createCalls } = makeUseCase();
    const res = await useCase.execute(baseInput({ email: "budi+magang@gmail.com" }));
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    expect(createCalls).toHaveLength(0);
  });

  describe("gerbang tautan voting", () => {
    it("tanpa token share-link → AUTHORIZATION, akun tidak dibuat", async () => {
      const { useCase, createCalls, tokenDicari } = makeUseCase();
      const res = await useCase.execute(baseInput({ shareToken: null }));
      expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
      expect(createCalls).toHaveLength(0);
      expect(tokenDicari).toHaveLength(0);
    });

    it("token kosong/spasi → AUTHORIZATION", async () => {
      const { useCase, createCalls } = makeUseCase();
      const res = await useCase.execute(baseInput({ shareToken: "   " }));
      expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
      expect(createCalls).toHaveLength(0);
    });

    it("token tak dikenal → AUTHORIZATION", async () => {
      const { useCase, createCalls, tokenDicari } = makeUseCase({ voting: null });
      const res = await useCase.execute(baseInput());
      expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
      expect(createCalls).toHaveLength(0);
      expect(tokenDicari).toEqual(["abc234defg"]);
    });

    it("voting sudah berakhir → AUTHORIZATION", async () => {
      const { useCase, createCalls } = makeUseCase({
        voting: votingTerbuka({ berakhirPada: new Date("2026-08-14T23:59:59Z") }),
      });
      const res = await useCase.execute(baseInput());
      expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
      expect(createCalls).toHaveLength(0);
    });

    it("voting ditutup paksa → AUTHORIZATION", async () => {
      const { useCase, createCalls } = makeUseCase({
        voting: votingTerbuka({ ditutupPaksaPada: new Date("2026-08-10T00:00:00Z") }),
      });
      const res = await useCase.execute(baseInput());
      expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
      expect(createCalls).toHaveLength(0);
    });

    it("voting belum dimulai tetapi belum berakhir → pendaftaran tetap boleh", async () => {
      const { useCase, createCalls } = makeUseCase({
        voting: votingTerbuka({
          mulaiPada: new Date("2026-09-01T00:00:00Z"),
          berakhirPada: new Date("2026-09-30T00:00:00Z"),
        }),
      });
      const res = await useCase.execute(baseInput());
      expect(isOk(res)).toBe(true);
      expect(createCalls).toHaveLength(1);
    });

    it("gerbang dicek sebelum email, jadi tanpa tautan tidak bisa menebak email terdaftar", async () => {
      const { useCase } = makeUseCase({ voting: null, byEmail: userFrom() });
      const res = await useCase.execute(baseInput());
      expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
    });
  });
});

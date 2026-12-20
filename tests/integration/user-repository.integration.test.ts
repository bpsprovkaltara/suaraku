/**
 * Integrasi pertama ke DB nyata: PrismaUserRepository terhadap
 * `suaraku_<slug>_test` dari globalSetup (project integration; gagal tanpa TEST_DATABASE_URL).
 */
import { beforeAll, describe, expect, it } from "bun:test";
import { TEST_ACCOUNTS, TEST_PASSWORD } from "../../prisma/test-accounts";
import { testDatabaseUrl } from "../helpers/integration-db";
import type { PrismaUserRepository } from "@/infrastructure/database/repositories/PrismaUserRepository";
import type { BcryptPasswordHasher } from "@/infrastructure/auth/BcryptPasswordHasher";

const url = testDatabaseUrl();

describe("PrismaUserRepository (DB nyata)", () => {
  let users: PrismaUserRepository;
  let hasher: BcryptPasswordHasher;

  beforeAll(async () => {
    // Client Prisma membaca DATABASE_URL saat modul di-import: set dulu, baru import.
    process.env.DATABASE_URL = url;
    users = new (await import("@/infrastructure/database/repositories/PrismaUserRepository")).PrismaUserRepository();
    hasher = new (await import("@/infrastructure/auth/BcryptPasswordHasher")).BcryptPasswordHasher();
    const { prisma } = await import("@/infrastructure/database/prisma/client");
    // ADMIN wajib terikat bidang (aturan domain User).
    const bidang = await prisma.bidang.create({ data: { slug: "ipds", label: "IPDS", namaLengkap: "Uji IPDS", color: "214 89% 45%" } });
    const passwordHash = await hasher.hash(TEST_PASSWORD);
    for (const a of TEST_ACCOUNTS) {
      const user = await users.create({
        nama: a.nama,
        nip: a.nip,
        username: a.username,
        passwordHash,
        roles: a.roles,
        unitKerja: a.unitKerja,
        bidangId: a.bidangSlug ? bidang.id : null,
      });
      if (!a.aktif) await users.update(user.id, { aktif: false });
    }
  });

  it("akun uji tersimpan dan sandi TEST_PASSWORD cocok", async () => {
    const pegawai = await users.findByUsername("pegawai");
    expect(pegawai?.roles).toEqual(["PEGAWAI"]);
    expect(await hasher.verify(TEST_PASSWORD, pegawai!.passwordHash)).toBe(true);
  });

  it("filter peran dan status aktif berjalan di SQL", async () => {
    const aktif = await users.list({ role: "PEGAWAI", aktif: true });
    expect(aktif.map((u) => u.username).sort()).toEqual(["pegawai", "pegawai2", "tanpaunit"]);
    expect((await users.findByUsername("nonaktif"))?.aktif).toBe(false);
  });
});

import { PrismaClient, Role } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

import type { PegawaiSeed } from "./data/pegawai.types";
import { BIDANG } from "./data/bidang";

// Sama dengan BcryptPasswordHasher (yang tidak ikut ke image migrator):
// potong ke 72 byte agar cocok dengan verifikasi saat login.
// Pengecualian port Bun.* (TESTING.md §2a): seed adalah skrip, bukan kode aplikasi.
const hashPassword = (plain: string) =>
  Bun.password.hash(new TextEncoder().encode(plain).subarray(0, 72), { algorithm: "bcrypt", cost: 10 });

// Load .env for local runs (Node built-in). No-op in the container where
// DATABASE_URL / INITIAL_USER_PASSWORD are injected and no .env file exists.
try {
  process.loadEnvFile();
} catch {
  // no .env — env comes from the runtime
}

/**
 * PRODUCTION populate — additive only, never overwrites, never deletes.
 *
 * Unlike `seed.ts` (destructive demo, localhost-only), this is SAFE to run against
 * production. It seeds the 5 bidang (`prisma/data/bidang.ts`) and the real roster
 * (`prisma/data/private/pegawai.ts` — PII, gitignored, so it is NOT in images built
 * from git; copy it into the container before running this).
 *
 * Roles & bidang come from pegawai.ts (dua SUPERADMIN, delapan ADMIN scoped
 * ke bidang, satu PIMPINAN, dan sisanya PEGAWAI).
 *
 * Re-run safety: rows that already exist (matched by bidang.slug / user.username)
 * are SKIPPED entirely — nothing is ever updated or overwritten. Re-running only
 * INSERTs rows not yet present (e.g. pegawai baru / mutasi masuk). So edits made
 * later via the UI (role, bidang, password, status) always survive.
 *
 * New accounts require INITIAL_USER_PASSWORD (no weak default) and are created
 * with mustChangePassword=true.
 */

const INITIAL_PASSWORD = process.env.INITIAL_USER_PASSWORD?.trim();
if (!INITIAL_PASSWORD || INITIAL_PASSWORD.length < 8) {
  throw new Error(
    "INITIAL_USER_PASSWORD wajib di-set (≥ 8 karakter) untuk seed-prod. Tidak ada default lemah.",
  );
}
const seedPassword: string = INITIAL_PASSWORD;

// Loaded at runtime: a static import would break `tsc` on clones without the file.
const ROSTER_PATH = "./data/private/pegawai";
async function loadRoster(): Promise<PegawaiSeed[]> {
  try {
    return ((await import(ROSTER_PATH)) as { PEGAWAI: PegawaiSeed[] }).PEGAWAI;
  } catch (e) {
    throw new Error(
      "Roster pegawai tidak ditemukan di prisma/data/private/pegawai.ts (PII, gitignored). " +
        "Salin file itu dari arsip lokal; di container: docker cp ke /migrate/prisma/data/private/.",
      { cause: e },
    );
  }
}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const PEGAWAI = await loadRoster();

  // 1. Bidang (needed before linking ADMIN.bidangId). Create-if-absent only —
  //    existing rows are left untouched; we still grab their id to link admins.
  const bidangIdBySlug = new Map<string, string>();
  let bidangCreated = 0;
  for (const b of BIDANG) {
    const existing = await prisma.bidang.findUnique({
      where: { slug: b.slug },
      select: { id: true },
    });
    if (existing) {
      bidangIdBySlug.set(b.slug, existing.id);
    } else {
      const row = await prisma.bidang.create({ data: b, select: { id: true } });
      bidangIdBySlug.set(b.slug, row.id);
      bidangCreated++;
    }
  }

  // 2. Users. Insert only when the username is absent; existing rows are SKIPPED
  //    entirely (no update) so nothing is ever overwritten.
  const passwordHash = await hashPassword(seedPassword);
  let created = 0;
  let skipped = 0;

  for (const p of PEGAWAI) {
    const existing = await prisma.user.findUnique({
      where: { username: p.username },
      select: { id: true },
    });
    if (existing) {
      skipped++;
      continue;
    }

    const bidangId = p.bidangSlug ? bidangIdBySlug.get(p.bidangSlug) ?? null : null;
    if (p.bidangSlug && !bidangId) {
      throw new Error(`Bidang slug tak dikenal untuk ${p.username}: ${p.bidangSlug}`);
    }
    // Only ADMIN is bidang-scoped; never scope SUPERADMIN/PIMPINAN/PEGAWAI.
    const scopedBidangId = p.role === Role.ADMIN ? bidangId : null;

    await prisma.user.create({
      data: {
        nama: p.nama,
        nip: p.nip,
        nipBps: p.nipBps, // NIP khusus BPS
        inisial: p.inisial,
        nomorWa: p.nomorWa ?? null,
        roles: [p.role],
        bidangId: scopedBidangId,
        username: p.username,
        passwordHash,
        mustChangePassword: true,
        aktif: true,
      },
    });
    created++;
  }

  const supers = PEGAWAI.filter(
    (p) =>
      p.role === Role.SUPERADMIN ||
      (Array.isArray((p as { roles?: Role[] }).roles) &&
        ((p as { roles?: Role[] }).roles ?? []).includes(Role.SUPERADMIN)),
  ).map((p) => p.username);
  console.log(
    `Populate selesai: bidang ${bidangCreated} dibuat / ${BIDANG.length - bidangCreated} dilewati; ` +
      `user ${created} dibuat / ${skipped} dilewati (total ${PEGAWAI.length}).`,
  );
  console.log(`SUPERADMIN (di data sumber): ${supers.join(", ")}`);
  if (created > 0) {
    console.log(
      `${created} akun baru dibuat dengan mustChangePassword=true. Password awal dari INITIAL_USER_PASSWORD (tidak dicetak).`,
    );
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect().finally(() => process.exit(1));
  });

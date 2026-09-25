import { Role } from "../../src/generated/prisma/client";

/**
 * Shape of one roster row. The real roster is PII (NIP, nomor WA) and lives in
 * the gitignored `prisma/data/private/pegawai.ts`, exporting `PEGAWAI: PegawaiSeed[]`.
 */
export type PegawaiSeed = {
  nama: string;
  username: string;
  nipBps: string;
  nip: string;
  jabatan: string;
  inisial: string;
  role: Role;
  bidangSlug?: string;
  nomorWa?: string | null;
  seedKey?: string;
};

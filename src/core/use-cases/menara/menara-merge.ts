import type { MenaraPegawaiRecord } from "@/core/ports/IMenaraDirectory";

// Seluruh aturan "apa yang terjadi pada user Suaraku karena satu record Menara"
// hidup di sini sebagai fungsi murni: tanpa I/O, tanpa Prisma, tanpa waktu.
// Use case hanya mengeksekusi aksi yang dihasilkan.

/** Proyeksi user Suaraku yang cukup untuk memutuskan aksi. */
export type MenaraLinkCandidate = {
  id: string;
  menaraPegawaiId: string | null;
  nip: string | null;
  nipBps: string | null;
  nama: string;
  username: string;
  unitKerja: string | null;
  nomorWa: string | null;
  foto: string | null;
  aktif: boolean;
  /** `aktif: false` ditulis oleh sync, bukan keputusan admin. */
  dinonaktifkanMenara: boolean;
  /** SUPERADMIN tak boleh dinonaktifkan sync — invariant "minimal satu superadmin aktif". */
  isSuperAdmin: boolean;
  menaraUpdatedAt: Date | null;
  email: string | null;
};

/** Hanya field milik Menara. Field lokal sengaja tak punya slot di tipe ini. */
export type MenaraProfilePatch = {
  menaraPegawaiId: string;
  menaraUpdatedAt: Date;
  nama?: string;
  nip?: string;
  nipBps?: string | null;
  unitKerja?: string | null;
  username?: string;
  nomorWa?: string | null;
  foto?: string | null;
  email?: string;
  /** Selalu ditulis berpasangan; `true` hanya untuk akun yang dulu dinonaktifkan sync. */
  aktif?: boolean;
  dinonaktifkanMenara?: boolean;
};

/** Berkas lengkap untuk akun baru. Password dan role ditentukan use case, bukan di sini. */
export type MenaraCreateDraft = {
  menaraPegawaiId: string;
  menaraUpdatedAt: Date;
  nama: string;
  nip: string;
  nipBps: string | null;
  unitKerja: string | null;
  username: string;
  nomorWa: string | null;
  foto: string | null;
  email: string;
};

type Terapan = {
  userId: string;
  patch: MenaraProfilePatch;
  deactivates: boolean;
  reactivates: boolean;
  /** Menara meminta nonaktif tapi ditahan karena target SUPERADMIN. */
  blockedDeactivation: boolean;
  /** Username berubah = kredensial login lama tak berlaku; admin perlu tahu. */
  usernameChanged: boolean;
};

export type MenaraAction =
  | { kind: "skipped"; menaraPegawaiId: string; nip: string }
  | { kind: "conflict"; menaraPegawaiId: string; nip: string; alasan: string }
  | { kind: "unchanged"; userId: string }
  | { kind: "create"; draft: MenaraCreateDraft }
  | ({ kind: "link" } & Terapan)
  | ({ kind: "update" } & Terapan);

const STATUS_NONAKTIF = new Set(["PENSIUN", "PINDAH", "NON_AKTIF"]);
const DOMAIN = "@bps.go.id";
const POLA_USERNAME = /^[a-z0-9][a-z0-9._-]{2,}$/;

/**
 * Username Suaraku = local-part email Menara. `Pegawai.username` di Menara
 * nullable sehingga tak bisa jadi sumber tunggal; `email` wajib dan unique.
 * `null` berarti "tidak bisa diturunkan" — pemanggil melaporkannya sebagai
 * konflik, bukan menebak.
 */
export function deriveUsername(email: string): string | null {
  const normal = email.trim().toLowerCase();
  if (!normal.endsWith(DOMAIN)) return null;
  const local = normal.slice(0, -DOMAIN.length);
  return POLA_USERNAME.test(local) ? local : null;
}

function conflict(record: MenaraPegawaiRecord, alasan: string): MenaraAction {
  return { kind: "conflict", menaraPegawaiId: record.menaraPegawaiId, nip: record.nip, alasan };
}

export function resolveMenaraAction(
  record: MenaraPegawaiRecord,
  candidates: readonly MenaraLinkCandidate[],
): MenaraAction {
  const username = deriveUsername(record.email);
  const email = record.email.trim().toLowerCase();
  const harusNonaktif = record.deleted || STATUS_NONAKTIF.has(record.status);

  const bySource = candidates.find((c) => c.menaraPegawaiId === record.menaraPegawaiId);
  const cocokNip = candidates.filter((c) => c.nip !== null && c.nip === record.nip);

  // `nip` tidak unique di Suaraku: memilih salah satu berarti menaut identitas
  // pegawai secara nondeterministik. Serahkan ke admin.
  if (!bySource && cocokNip.length > 1) {
    return conflict(record, "NIP ini dipakai lebih dari satu pengguna Suaraku.");
  }

  const byNip = cocokNip[0];
  if (bySource && byNip && bySource.id !== byNip.id) {
    return conflict(record, "ID Menara dan NIP menunjuk pengguna Suaraku yang berbeda.");
  }

  const target = bySource ?? byNip;

  if (!target) {
    // Jangan membuat akun hanya untuk langsung menonaktifkannya.
    if (harusNonaktif) {
      return { kind: "skipped", menaraPegawaiId: record.menaraPegawaiId, nip: record.nip };
    }
    if (username === null) {
      return conflict(record, `Email "${record.email}" bukan alamat ${DOMAIN}; username tak dapat diturunkan.`);
    }
    if (candidates.some((c) => c.username === username)) {
      return conflict(record, `Username "${username}" sudah dipakai pengguna Suaraku lain.`);
    }
    if (candidates.some((c) => c.email === email)) {
      return conflict(record, `Email "${email}" sudah dipakai pengguna Suaraku lain.`);
    }
    return {
      kind: "create",
      draft: {
        menaraPegawaiId: record.menaraPegawaiId,
        menaraUpdatedAt: new Date(record.updatedAt),
        nama: record.nama,
        nip: record.nip,
        nipBps: record.nipBps ?? null,
        unitKerja: record.unitKerja ?? null,
        username,
        nomorWa: record.nomorWa ?? null,
        foto: record.foto ?? null,
        email,
      },
    };
  }

  if (!bySource && target.menaraPegawaiId !== null) {
    return conflict(record, "NIP sudah tertaut ke ID Menara lain.");
  }
  // Akun yang ditutup tak perlu username atau email baru, jadi pencabutan akses tak pernah tertahan keduanya.
  const masalahUsername = harusNonaktif
    ? null
    : username === null
      ? `Email "${record.email}" bukan alamat ${DOMAIN}; username tak dapat diturunkan.`
      : candidates.some((c) => c.username === username && c.id !== target.id)
        ? `Username "${username}" sudah dipakai pengguna Suaraku lain.`
        : candidates.some((c) => c.email === email && c.id !== target.id)
          ? `Email "${email}" sudah dipakai pengguna Suaraku lain.`
          : null;
  if (masalahUsername !== null) {
    return conflict(record, masalahUsername);
  }

  // Sync tak boleh mengunci aplikasi dari dirinya sendiri: penonaktifan
  // SUPERADMIN selalu keputusan manusia.
  const blockedDeactivation = harusNonaktif && target.aktif && target.isSuperAdmin;
  const deactivates = harusNonaktif && target.aktif && !target.isSuperAdmin;
  const reactivates = !harusNonaktif && !target.aktif && target.dinonaktifkanMenara;

  const patch: MenaraProfilePatch = {
    menaraPegawaiId: record.menaraPegawaiId,
    menaraUpdatedAt: new Date(record.updatedAt),
  };
  if (record.nama !== target.nama) patch.nama = record.nama;
  if (record.nip !== target.nip) patch.nip = record.nip;
  if (record.nipBps !== undefined && record.nipBps !== target.nipBps) patch.nipBps = record.nipBps;
  if (record.unitKerja !== undefined && record.unitKerja !== target.unitKerja) {
    patch.unitKerja = record.unitKerja;
  }
  if (record.nomorWa !== undefined && record.nomorWa !== target.nomorWa) patch.nomorWa = record.nomorWa;
  if (record.foto !== undefined && record.foto !== target.foto) patch.foto = record.foto;
  if (!harusNonaktif && username !== null) {
    if (username !== target.username) patch.username = username;
    if (email !== target.email) patch.email = email;
  }
  if (deactivates || reactivates) {
    patch.aktif = reactivates;
    patch.dinonaktifkanMenara = deactivates;
  }

  const hanyaMetadata = Object.keys(patch).length === 2;
  const sudahSegar = target.menaraUpdatedAt?.getTime() === patch.menaraUpdatedAt.getTime();
  if (bySource && hanyaMetadata && sudahSegar && !blockedDeactivation) {
    return { kind: "unchanged", userId: target.id };
  }

  return {
    kind: bySource ? "update" : "link",
    userId: target.id,
    patch,
    deactivates,
    reactivates,
    blockedDeactivation,
    usernameChanged: patch.username !== undefined,
  };
}

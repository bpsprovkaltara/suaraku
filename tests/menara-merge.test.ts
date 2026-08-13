import { describe, expect, it } from "vitest";

import type { MenaraPegawaiRecord } from "@/core/services/IMenaraDirectory";
import {
  deriveUsername,
  resolveMenaraAction,
  type MenaraLinkCandidate,
} from "@/core/use-cases/menara/menara-merge";

function makeRecord(overrides: Partial<MenaraPegawaiRecord> = {}): MenaraPegawaiRecord {
  return {
    menaraPegawaiId: "m-1",
    nip: "199001012015011001",
    nipBps: "3401",
    nama: "Fachri Lazuardi",
    email: "fachri.lazuardi@bps.go.id",
    nomorWa: "081234567890",
    foto: "https://menara.example.go.id/foto/m-1.jpg",
    unitKerja: "BPS Provinsi Kalimantan Utara",
    status: "AKTIF",
    updatedAt: "2026-08-01T00:00:00.000Z",
    deleted: false,
    ...overrides,
  };
}

function makeCandidate(overrides: Partial<MenaraLinkCandidate> = {}): MenaraLinkCandidate {
  return {
    id: "u-1",
    menaraPegawaiId: null,
    nip: "199001012015011001",
    nipBps: null,
    nama: "Fachri",
    username: "fachri.lazuardi",
    unitKerja: null,
    nomorWa: null,
    foto: null,
    aktif: true,
    isSuperAdmin: false,
    menaraUpdatedAt: null,
    email: null,
    ...overrides,
  };
}

describe("deriveUsername", () => {
  it("membuang domain @bps.go.id", () => {
    expect(deriveUsername("fachri.lazuardi@bps.go.id")).toBe("fachri.lazuardi");
  });

  it("menormalkan huruf besar dan spasi", () => {
    expect(deriveUsername("  Fachri.Lazuardi@BPS.GO.ID  ")).toBe("fachri.lazuardi");
  });

  it("menolak domain lain", () => {
    expect(deriveUsername("fachri@gmail.com")).toBeNull();
    expect(deriveUsername("fachri@bps.go.id.evil.com")).toBeNull();
  });

  it("menolak local-part yang tak layak jadi username", () => {
    expect(deriveUsername("@bps.go.id")).toBeNull();
    expect(deriveUsername("ab@bps.go.id")).toBeNull();
    expect(deriveUsername("fachri lazuardi@bps.go.id")).toBeNull();
  });
});

describe("resolveMenaraAction — pembuatan akun", () => {
  it("membuat akun baru bila pegawai belum ada di Suaraku", () => {
    const action = resolveMenaraAction(makeRecord(), []);
    expect(action.kind).toBe("create");
    if (action.kind !== "create") return;
    expect(action.draft).toEqual({
      menaraPegawaiId: "m-1",
      menaraUpdatedAt: new Date("2026-08-01T00:00:00.000Z"),
      nama: "Fachri Lazuardi",
      nip: "199001012015011001",
      nipBps: "3401",
      unitKerja: "BPS Provinsi Kalimantan Utara",
      username: "fachri.lazuardi",
      nomorWa: "081234567890",
      foto: "https://menara.example.go.id/foto/m-1.jpg",
      email: "fachri.lazuardi@bps.go.id",
    });
  });

  it("menormalkan email Menara berhuruf campuran saat membuat draft akun", () => {
    const action = resolveMenaraAction(makeRecord({ email: "Fachri.Lazuardi@BPS.GO.ID" }), []);
    expect(action.kind).toBe("create");
    if (action.kind !== "create") return;
    expect(action.draft.email).toBe("fachri.lazuardi@bps.go.id");
  });

  it("tidak membuat akun untuk pegawai yang sudah dihapus", () => {
    expect(resolveMenaraAction(makeRecord({ deleted: true }), []).kind).toBe("skipped");
  });

  it.each(["PENSIUN", "PINDAH", "NON_AKTIF"] as const)(
    "tidak membuat akun untuk status %s",
    (status) => {
      expect(resolveMenaraAction(makeRecord({ status }), []).kind).toBe("skipped");
    },
  );

  it("menolak membuat akun bila email di luar domain BPS", () => {
    const action = resolveMenaraAction(makeRecord({ email: "orang@gmail.com" }), []);
    expect(action.kind).toBe("conflict");
    if (action.kind !== "conflict") return;
    expect(action.alasan).toMatch(/bps\.go\.id/i);
  });

  it("menolak membuat akun bila username sudah dipakai pengguna lain", () => {
    const action = resolveMenaraAction(makeRecord(), [
      makeCandidate({ id: "u-lain", nip: null, username: "fachri.lazuardi" }),
    ]);
    expect(action.kind).toBe("conflict");
    if (action.kind !== "conflict") return;
    expect(action.alasan).toMatch(/username/i);
  });
});

describe("resolveMenaraAction — penautan dan pembaruan", () => {
  it("menautkan user yang cocok NIP dan menulis seluruh field milik Menara", () => {
    const action = resolveMenaraAction(makeRecord(), [makeCandidate({ username: "fachri.lama" })]);
    expect(action.kind).toBe("link");
    if (action.kind !== "link") return;
    expect(action.userId).toBe("u-1");
    expect(action.patch).toEqual({
      menaraPegawaiId: "m-1",
      menaraUpdatedAt: new Date("2026-08-01T00:00:00.000Z"),
      nama: "Fachri Lazuardi",
      nipBps: "3401",
      unitKerja: "BPS Provinsi Kalimantan Utara",
      username: "fachri.lazuardi",
      nomorWa: "081234567890",
      foto: "https://menara.example.go.id/foto/m-1.jpg",
      email: "fachri.lazuardi@bps.go.id",
    });
    expect(action.usernameChanged).toBe(true);
  });

  it("tidak pernah menyentuh field milik Suaraku", () => {
    const action = resolveMenaraAction(makeRecord(), [makeCandidate()]);
    if (action.kind !== "link") throw new Error("expected link");
    const keys = Object.keys(action.patch);
    for (const lokal of ["passwordHash", "roles", "mustChangePassword", "inisial", "bidangId"]) {
      expect(keys).not.toContain(lokal);
    }
  });

  it("melaporkan unchanged bila sudah tertaut dan tidak ada perubahan", () => {
    const candidate = makeCandidate({
      menaraPegawaiId: "m-1",
      nama: "Fachri Lazuardi",
      nipBps: "3401",
      unitKerja: "BPS Provinsi Kalimantan Utara",
      username: "fachri.lazuardi",
      nomorWa: "081234567890",
      foto: "https://menara.example.go.id/foto/m-1.jpg",
      menaraUpdatedAt: new Date("2026-08-01T00:00:00.000Z"),
      email: "fachri.lazuardi@bps.go.id",
    });
    expect(resolveMenaraAction(makeRecord(), [candidate]).kind).toBe("unchanged");
  });

  it("tidak menandai berubah bila email Menara hanya beda huruf besar/kecil dari email tersimpan", () => {
    const candidate = makeCandidate({
      menaraPegawaiId: "m-1",
      nama: "Fachri Lazuardi",
      nipBps: "3401",
      unitKerja: "BPS Provinsi Kalimantan Utara",
      username: "fachri.lazuardi",
      nomorWa: "081234567890",
      foto: "https://menara.example.go.id/foto/m-1.jpg",
      menaraUpdatedAt: new Date("2026-08-01T00:00:00.000Z"),
      email: "fachri.lazuardi@bps.go.id",
    });
    const action = resolveMenaraAction(makeRecord({ email: "Fachri.Lazuardi@BPS.GO.ID" }), [candidate]);
    expect(action.kind).toBe("unchanged");
  });

  it("menolak mengganti username bila bentrok dengan pengguna lain", () => {
    const action = resolveMenaraAction(makeRecord(), [
      makeCandidate({ id: "u-1", menaraPegawaiId: "m-1", username: "fachri.lama" }),
      makeCandidate({ id: "u-2", nip: null, username: "fachri.lazuardi" }),
    ]);
    expect(action.kind).toBe("conflict");
    if (action.kind !== "conflict") return;
    expect(action.alasan).toMatch(/username/i);
  });

  it("menonaktifkan pada tombstone", () => {
    const action = resolveMenaraAction(makeRecord({ deleted: true }), [
      makeCandidate({ menaraPegawaiId: "m-1" }),
    ]);
    if (action.kind !== "update") throw new Error("expected update");
    expect(action.patch.aktif).toBe(false);
    expect(action.deactivates).toBe(true);
  });

  it.each(["PENSIUN", "PINDAH", "NON_AKTIF"] as const)("menonaktifkan pada status %s", (status) => {
    const action = resolveMenaraAction(makeRecord({ status }), [
      makeCandidate({ menaraPegawaiId: "m-1" }),
    ]);
    if (action.kind !== "update") throw new Error("expected update");
    expect(action.patch.aktif).toBe(false);
  });

  it("tidak menonaktifkan pada status CUTI", () => {
    const action = resolveMenaraAction(makeRecord({ status: "CUTI" }), [
      makeCandidate({ menaraPegawaiId: "m-1" }),
    ]);
    if (action.kind !== "update") throw new Error("expected update");
    expect(action.patch.aktif).toBeUndefined();
  });

  it("tidak pernah mengaktifkan kembali user nonaktif", () => {
    const action = resolveMenaraAction(makeRecord({ status: "AKTIF" }), [
      makeCandidate({ menaraPegawaiId: "m-1", aktif: false }),
    ]);
    if (action.kind !== "update") throw new Error("expected update");
    expect(action.patch.aktif).toBeUndefined();
    expect(action.deactivates).toBe(false);
  });

  it("tidak pernah menonaktifkan akun SUPERADMIN", () => {
    const action = resolveMenaraAction(makeRecord({ deleted: true }), [
      makeCandidate({ menaraPegawaiId: "m-1", isSuperAdmin: true }),
    ]);
    if (action.kind !== "update") throw new Error("expected update");
    expect(action.patch.aktif).toBeUndefined();
    expect(action.deactivates).toBe(false);
    expect(action.blockedDeactivation).toBe(true);
  });
});

describe("resolveMenaraAction — konflik identitas", () => {
  it("melaporkan konflik bila ID Menara dan NIP menunjuk user berbeda", () => {
    const action = resolveMenaraAction(makeRecord(), [
      makeCandidate({ id: "u-1", menaraPegawaiId: "m-1", nip: "000000000000000000" }),
      makeCandidate({ id: "u-2", menaraPegawaiId: null, username: "lain" }),
    ]);
    expect(action.kind).toBe("conflict");
  });

  it("melaporkan konflik bila NIP sudah tertaut ke ID Menara lain", () => {
    const action = resolveMenaraAction(makeRecord(), [makeCandidate({ menaraPegawaiId: "m-lain" })]);
    expect(action.kind).toBe("conflict");
  });

  it("melaporkan konflik bila NIP dipakai lebih dari satu user Suaraku", () => {
    const action = resolveMenaraAction(makeRecord(), [
      makeCandidate({ id: "u-1", username: "a" }),
      makeCandidate({ id: "u-2", username: "b" }),
    ]);
    expect(action.kind).toBe("conflict");
    if (action.kind !== "conflict") return;
    expect(action.alasan).toMatch(/lebih dari satu/i);
  });

  it("menolak koreksi NIP yang menabrak NIP pengguna Suaraku lain", () => {
    // Menara mengoreksi NIP pegawai yang sudah tertaut, tapi NIP barunya sudah
    // dipakai user Suaraku lain. Menerapkan patch akan membuat dua user ber-NIP
    // sama — dan `nip` tidak unique di Suaraku, jadi database tak akan menahannya.
    const action = resolveMenaraAction(makeRecord({ nip: "199001012015011009" }), [
      makeCandidate({ id: "u-1", menaraPegawaiId: "m-1", nip: "199001012015011001" }),
      makeCandidate({ id: "u-2", menaraPegawaiId: null, nip: "199001012015011009", username: "orang.lain" }),
    ]);
    expect(action.kind).toBe("conflict");
  });
});

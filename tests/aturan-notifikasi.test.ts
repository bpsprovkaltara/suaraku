import { describe, expect, it } from "bun:test";

import {
  rencanaBalasan,
  rencanaDitugaskan,
  rencanaDitutup,
  rencanaDitutupOtomatis,
  rencanaPengingatKonfirmasi,
  rencanaSlaMendekati,
  rencanaSlaPengingat,
  rencanaSlaTerlampaui,
  rencanaStatus,
  rencanaTiketBaru,
  TUNDA_WA_BALASAN_MENIT,
  urlPenuh,
  type RencanaNotifikasi,
} from "@/core/services/notifications/aturan-notifikasi";
import { konteksTiket, PETUGAS } from "./helpers/notifikasi-fakes";

const ctx = { baseUrl: "https://suaraku.example.go.id/" };
const t = konteksTiket();

// Judul tiket tidak boleh keluar ke WA atau push (keputusan: tanpa judul).
function tanpaJudul(rencana: RencanaNotifikasi[]) {
  for (const r of rencana) {
    expect(r.wa?.teks ?? "").not.toContain(t.judul);
    expect(r.push?.judul ?? "").not.toContain(t.judul);
    expect(r.push?.teks ?? "").not.toContain(t.judul);
  }
}

describe("urlPenuh", () => {
  it("menggabungkan base URL tanpa garis miring ganda, atau tetap relatif", () => {
    expect(urlPenuh("https://a.id/", "/tiket/X")).toBe("https://a.id/tiket/X");
    expect(urlPenuh("  ", "/tiket/X")).toBe("/tiket/X");
  });
});

describe("rencanaTiketBaru", () => {
  it("semua petugas bidang dapat aplikasi + push; WA hanya admin bidang", () => {
    const r = rencanaTiketBaru(ctx, t, PETUGAS);
    expect(r.map((x) => x.userId)).toEqual(["admin-1", "pegawai-1", "pegawai-2"]);
    expect(r.every((x) => x.push !== null)).toBe(true);
    expect(r.filter((x) => x.wa).map((x) => x.userId)).toEqual(["admin-1"]);
    const wa = r[0]!.wa!;
    expect(wa.wajib).toBe(false);
    expect(wa.teks).toContain("TKT-2026-0001");
    expect(wa.teks).toContain("Cuti & Kepegawaian");
    expect(wa.teks).toContain("https://suaraku.example.go.id/tiket/TKT-2026-0001");
    expect(r[0]!.teks).toContain(t.judul); // aplikasi boleh memuat judul
    tanpaJudul(r);
  });

  it("pelapor yang juga petugas bidang tidak mendapat notifikasi tiketnya sendiri", () => {
    const r = rencanaTiketBaru(ctx, konteksTiket({ pelaporId: "pegawai-1" }), PETUGAS);
    expect(r.map((x) => x.userId)).not.toContain("pegawai-1");
  });

  it("petugas ganda hanya dihitung sekali", () => {
    expect(rencanaTiketBaru(ctx, t, [...PETUGAS, PETUGAS[0]!])).toHaveLength(3);
  });
});

describe("rencanaDitugaskan", () => {
  it("pelapor: push tanpa WA; penanggung jawab: WA wajib dan segera", () => {
    const r = rencanaDitugaskan(ctx, konteksTiket({ assigneeId: "pegawai-1", assigneeNama: "Siti" }), "pegawai-1");
    const pelapor = r.find((x) => x.userId === "pelapor")!;
    const pic = r.find((x) => x.userId === "pegawai-1")!;
    expect(pelapor.wa).toBeNull();
    expect(pelapor.push?.teks).toContain("Siti");
    expect(pelapor.tautan).toBe("/m/tiket/TKT-2026-0001");
    expect(pic.wa).toMatchObject({ wajib: true, mendesak: true, tundaMenit: 0 });
    expect(pic.tautan).toBe("/tiket/TKT-2026-0001");
    tanpaJudul(r);
  });

  it("delegasi ulang ke orang lain memakai kunci berbeda", () => {
    const a = rencanaDitugaskan(ctx, t, "pegawai-1").map((x) => x.kunci);
    const b = rencanaDitugaskan(ctx, t, "pegawai-2").map((x) => x.kunci);
    expect(a.some((k) => b.includes(k))).toBe(false);
  });

  it("pelapor yang menugaskan dirinya sendiri hanya menerima pesan penanggung jawab", () => {
    expect(rencanaDitugaskan(ctx, t, "pelapor").map((x) => x.userId)).toEqual(["pelapor"]);
  });
});

describe("rencanaStatus", () => {
  it("Diproses dan Tertunda: push tanpa WA", () => {
    for (const s of ["DIPROSES", "TERTUNDA"] as const) {
      const [r] = rencanaStatus(ctx, t, s, 1);
      expect(r!.userId).toBe("pelapor");
      expect(r!.push).not.toBeNull();
      expect(r!.wa).toBeNull();
    }
  });

  it("Selesai: WA tidak wajib, meminta konfirmasi, tanpa judul", () => {
    const r = rencanaStatus(ctx, t, "SELESAI", 1);
    expect(r[0]!.wa).toMatchObject({ wajib: false, tundaMenit: 0 });
    expect(r[0]!.wa!.teks).toContain("konfirmasi");
    tanpaJudul(r);
  });

  it("status yang sama di waktu berbeda memakai kunci berbeda (Tertunda bisa berulang)", () => {
    expect(rencanaStatus(ctx, t, "TERTUNDA", 1)[0]!.kunci).not.toBe(rencanaStatus(ctx, t, "TERTUNDA", 2)[0]!.kunci);
  });
});

describe("rencanaBalasan", () => {
  it("balasan petugas → pelapor; WA ditunda 60 menit", () => {
    const r = rencanaBalasan(ctx, konteksTiket({ assigneeId: "pegawai-1" }), "ev-1", "pegawai-1", PETUGAS);
    expect(r.map((x) => x.userId)).toEqual(["pelapor"]);
    expect(r[0]!.wa!.tundaMenit).toBe(TUNDA_WA_BALASAN_MENIT);
    expect(r[0]!.tautan).toBe("/m/tiket/TKT-2026-0001");
    tanpaJudul(r);
  });

  it("balasan pelapor → penanggung jawab bila ada", () => {
    const r = rencanaBalasan(ctx, konteksTiket({ assigneeId: "pegawai-2" }), "ev-1", "pelapor", PETUGAS);
    expect(r.map((x) => x.userId)).toEqual(["pegawai-2"]);
    expect(r[0]!.tautan).toBe("/tiket/TKT-2026-0001");
  });

  it("balasan pelapor tanpa penanggung jawab → admin bidang", () => {
    const r = rencanaBalasan(ctx, t, "ev-1", "pelapor", PETUGAS);
    expect(r.map((x) => x.userId)).toEqual(["admin-1"]);
  });

  it("penulis tidak dikabari balasannya sendiri", () => {
    const r = rencanaBalasan(ctx, konteksTiket({ pelaporId: "admin-1" }), "ev-1", "admin-1", PETUGAS);
    expect(r).toEqual([]);
  });
});

describe("rencanaDitutup", () => {
  it("rating baik: penanggung jawab di aplikasi saja", () => {
    const r = rencanaDitutup(konteksTiket({ assigneeId: "pegawai-1" }), 5, PETUGAS);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ userId: "pegawai-1", push: null, wa: null });
  });

  it("rating 1–2: admin bidang juga dikabari lewat push", () => {
    const r = rencanaDitutup(konteksTiket({ assigneeId: "pegawai-1" }), 2, PETUGAS);
    expect(r.find((x) => x.userId === "admin-1")?.push).not.toBeNull();
    expect(r.find((x) => x.userId === "pegawai-1")?.push).toBeNull();
  });

  it("penanggung jawab yang juga admin mendapat push sekali untuk rating rendah", () => {
    const r = rencanaDitutup(konteksTiket({ assigneeId: "admin-1" }), 1, PETUGAS);
    expect(r.filter((x) => x.userId === "admin-1")).toHaveLength(1);
    expect(r[0]!.push).not.toBeNull();
  });

  it("tanpa penanggung jawab dan rating baik: tidak ada notifikasi", () => {
    expect(rencanaDitutup(t, 4, PETUGAS)).toEqual([]);
  });
});

describe("konfirmasi dan tutup otomatis", () => {
  it("pengingat hari ke-3: aplikasi, push dan WA ke pelapor", () => {
    const r = rencanaPengingatKonfirmasi(ctx, t);
    expect(r[0]).toMatchObject({ userId: "pelapor", wa: { wajib: false } });
    tanpaJudul(r);
  });

  it("tutup otomatis: pelapor dan penanggung jawab di aplikasi", () => {
    const r = rencanaDitutupOtomatis(konteksTiket({ assigneeId: "pegawai-1" }));
    expect(r.map((x) => x.userId)).toEqual(["pelapor", "pegawai-1"]);
    expect(r.every((x) => x.wa === null && x.push === null)).toBe(true);
    expect(rencanaDitutupOtomatis(t)).toHaveLength(1);
  });
});

describe("SLA", () => {
  const sla = { id: "t-1", kode: "TKT-2026-0001", judul: t.judul, assigneeId: null as string | null };

  it("mendekati: push ke semua petugas bila belum ditugaskan, tanpa WA", () => {
    const r = rencanaSlaMendekati(sla, PETUGAS, 3);
    expect(r).toHaveLength(3);
    expect(r.every((x) => x.wa === null && x.push !== null)).toBe(true);
  });

  it("mendekati: hanya penanggung jawab aktif bila ada", () => {
    expect(rencanaSlaMendekati({ ...sla, assigneeId: "pegawai-2" }, PETUGAS, 3).map((x) => x.userId)).toEqual([
      "pegawai-2",
    ]);
  });

  it("penanggung jawab nonaktif (tidak di daftar petugas) → kembali ke petugas bidang", () => {
    expect(rencanaSlaMendekati({ ...sla, assigneeId: "keluar" }, PETUGAS, 3)).toHaveLength(3);
  });

  it("terlampaui: WA wajib ke penanggung jawab dan admin bidang", () => {
    const r = rencanaSlaTerlampaui(ctx, { ...sla, assigneeId: "pegawai-2" }, PETUGAS);
    expect(r.map((x) => x.userId).sort()).toEqual(["admin-1", "pegawai-2"]);
    expect(r.every((x) => x.wa?.wajib === true)).toBe(true);
    tanpaJudul(r);
  });

  it("terlampaui tanpa penanggung jawab: semua petugas push, WA hanya admin", () => {
    const r = rencanaSlaTerlampaui(ctx, sla, PETUGAS);
    expect(r).toHaveLength(3);
    expect(r.filter((x) => x.wa).map((x) => x.userId)).toEqual(["admin-1"]);
    expect(r.find((x) => x.userId === "admin-1")!.wa!.mendesak).toBe(true);
  });

  it("pengingat: di aplikasi saja, kunci per tahap", () => {
    const r = rencanaSlaPengingat({ ...sla, assigneeId: "pegawai-1" }, PETUGAS, 2, 2);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ push: null, wa: null, kunci: "sla:t-1:pengingat-2:pegawai-1" });
  });
});

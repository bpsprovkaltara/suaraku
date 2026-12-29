import { describe, expect, it } from "bun:test";

import { KabarkanKejadianTiket } from "@/core/use-cases/notifications/KabarkanKejadianTiket";
import { ProsesKonfirmasiTiket, TEKS_TUTUP_OTOMATIS } from "@/core/use-cases/notifications/ProsesKonfirmasiTiket";
import { assertOk } from "./helpers/assert-result";
import { FakeTiketRepo, konteksTiket, pipaTerbit } from "./helpers/notifikasi-fakes";

const ctx = { baseUrl: "https://suaraku.example.go.id" };
const NOW = new Date("2026-12-29T08:00:00.000Z");
const hariLalu = (n: number) => new Date(NOW.getTime() - n * 24 * 60 * 60 * 1000);

function setup(...tiket: ReturnType<typeof konteksTiket>[]) {
  const repo = new FakeTiketRepo(...tiket);
  const pipa = pipaTerbit(NOW);
  const kabar = new KabarkanKejadianTiket(repo, pipa.terbitkan, ctx, () => NOW);
  return { repo, kabar, ...pipa };
}

describe("KabarkanKejadianTiket", () => {
  it("tiket baru: notifikasi untuk tiap petugas, WA hanya admin", async () => {
    const s = setup(konteksTiket());
    expect(await s.kabar.tiketBaru("t-1")).toEqual({ notifikasi: 3, push: 3, wa: 1 });
  });

  it("tiket yang tidak ditemukan tidak menghasilkan apa-apa", async () => {
    const s = setup();
    const kosong = { notifikasi: 0, push: 0, wa: 0 };
    expect(await s.kabar.tiketBaru("x")).toEqual(kosong);
    expect(await s.kabar.ditugaskan("x", "p")).toEqual(kosong);
    expect(await s.kabar.statusBerubah("x", "SELESAI")).toEqual(kosong);
    expect(await s.kabar.balasan("x", "e", "p")).toEqual(kosong);
    expect(await s.kabar.ditutup("x", 1)).toEqual(kosong);
    expect(s.notif.created).toHaveLength(0);
  });

  it("penugasan, status, balasan dan penutupan memakai aturan masing-masing", async () => {
    const s = setup(konteksTiket({ assigneeId: "pegawai-1" }));
    expect(await s.kabar.ditugaskan("t-1", "pegawai-1")).toEqual({ notifikasi: 2, push: 2, wa: 1 });
    expect(await s.kabar.statusBerubah("t-1", "SELESAI")).toEqual({ notifikasi: 1, push: 1, wa: 1 });
    expect(await s.kabar.balasan("t-1", "ev-9", "pelapor")).toEqual({ notifikasi: 1, push: 1, wa: 1 });
    expect(await s.kabar.ditutup("t-1", 5)).toEqual({ notifikasi: 1, push: 0, wa: 0 });
  });

  it("rencana kosong tidak memanggil penerbit", async () => {
    const s = setup(konteksTiket());
    expect(await s.kabar.ditutup("t-1", 5)).toEqual({ notifikasi: 0, push: 0, wa: 0 });
  });
});

describe("ProsesKonfirmasiTiket", () => {
  function proses(...menunggu: { id: string; diselesaikanAt: Date; pengingatKonfirmasiAt: Date | null }[]) {
    const s = setup(konteksTiket(), konteksTiket({ id: "t-2", kode: "TKT-2026-0002", assigneeId: "pegawai-1" }));
    s.repo.menunggu = menunggu;
    const uc = new ProsesKonfirmasiTiket(s.repo, s.terbitkan, ctx, () => NOW);
    return { ...s, uc };
  }

  it("hari ke-3: pengingat sekali ke pelapor lewat aplikasi, push dan WA", async () => {
    const s = proses({ id: "t-1", diselesaikanAt: hariLalu(3), pengingatKonfirmasiAt: null });
    const res = await s.uc.execute();
    assertOk(res);
    expect(res.value).toEqual({ diperiksa: 1, diingatkan: 1, ditutup: 0 });
    expect(s.repo.diingatkan).toEqual(["t-1"]);
    expect(s.outbox.rows.map((r) => r.kanal)).toEqual(["PUSH", "WA"]);
  });

  it("yang sudah diingatkan tidak diingatkan lagi sebelum hari ke-7", async () => {
    const s = proses({ id: "t-1", diselesaikanAt: hariLalu(5), pengingatKonfirmasiAt: hariLalu(2) });
    const res = await s.uc.execute();
    assertOk(res);
    expect(res.value).toEqual({ diperiksa: 1, diingatkan: 0, ditutup: 0 });
  });

  it("hari ke-7: ditutup otomatis dan pelapor serta penanggung jawab dikabari", async () => {
    const s = proses({ id: "t-2", diselesaikanAt: hariLalu(7), pengingatKonfirmasiAt: hariLalu(4) });
    const res = await s.uc.execute();
    assertOk(res);
    expect(res.value.ditutup).toBe(1);
    expect(s.repo.ditutup).toEqual(["t-2"]);
    expect(s.notif.created.map((n) => n.userId)).toEqual(["pelapor", "pegawai-1"]);
    expect(TEKS_TUTUP_OTOMATIS).toContain("7 hari");
  });

  it("klaim yang kalah (cron tumpang tindih) tidak mengirim apa pun", async () => {
    const s = proses(
      { id: "t-1", diselesaikanAt: hariLalu(3), pengingatKonfirmasiAt: null },
      { id: "t-2", diselesaikanAt: hariLalu(8), pengingatKonfirmasiAt: null },
    );
    s.repo.tolakKlaim = new Set(["t-1", "t-2"]);
    const res = await s.uc.execute();
    assertOk(res);
    expect(res.value).toEqual({ diperiksa: 2, diingatkan: 0, ditutup: 0 });
    expect(s.notif.created).toHaveLength(0);
  });
});

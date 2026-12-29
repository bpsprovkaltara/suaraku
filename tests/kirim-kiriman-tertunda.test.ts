import { describe, expect, it } from "bun:test";

import { User } from "@/core/entities/User";
import { WaNotification } from "@/core/entities/WaNotification";
import type { INotifier, SendNotificationInput } from "@/core/ports/INotifier";
import type { HasilKirimPush, IPushSender, KirimPushInput } from "@/core/ports/IPushSender";
import type { IPerangkatPushRepository, PerangkatPush } from "@/core/repositories/IPerangkatPushRepository";
import type { IPreferensiNotifikasiRepository } from "@/core/repositories/IPreferensiNotifikasiRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { CreateWaNotificationDTO, IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import { KirimKirimanTertunda, MAKS_PERCOBAAN_PUSH } from "@/core/use-cases/notifications/KirimKirimanTertunda";
import { TerbitkanNotifikasi } from "@/core/use-cases/notifications/TerbitkanNotifikasi";
import type { RencanaNotifikasi } from "@/core/services/notifications/aturan-notifikasi";
import { assertOk } from "./helpers/assert-result";
import { FakeNotifRepo, FakeOutbox } from "./helpers/notifikasi-fakes";

const T0 = new Date("2026-12-29T08:00:00.000Z");
const menit = (n: number) => new Date(T0.getTime() + n * 60_000);

function user(id: string, opts: { aktif?: boolean; nomorWa?: string | null; menaraPegawaiId?: string | null } = {}) {
  return User.create({
    id,
    nama: `Pegawai ${id}`,
    nipBps: null,
    nip: null,
    username: id,
    passwordHash: "hash",
    roles: ["PEGAWAI"],
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa: opts.nomorWa === undefined ? "6281200000000" : opts.nomorWa,
    aktif: opts.aktif ?? true,
    bidangId: null,
    foto: null,
    menaraPegawaiId: opts.menaraPegawaiId ?? null,
    email: null,
    jenisKelamin: null,
    createdAt: T0,
    updatedAt: T0,
  });
}

function rencana(overrides: Partial<RencanaNotifikasi> = {}): RencanaNotifikasi {
  return {
    userId: "u-1",
    kunci: "tiket:t-1:status:SELESAI:1",
    ticketId: "t-1",
    judul: "Tiket selesai",
    teks: "Isi untuk aplikasi",
    tautan: "/m/tiket/TKT-2026-0001",
    push: { judul: "Tiket TKT-2026-0001 selesai", teks: "Mohon konfirmasi." },
    wa: { teks: "WA tanpa judul", wajib: false, mendesak: true, tundaMenit: 0 },
    ...overrides,
  };
}

class FakePush implements IPushSender {
  terkirim: KirimPushInput[] = [];
  hasil = new Map<string, HasilKirimPush>();
  constructor(private readonly nyala = true) {}
  aktif() {
    return this.nyala;
  }
  async kirim(input: KirimPushInput): Promise<HasilKirimPush> {
    this.terkirim.push(input);
    return this.hasil.get(input.fid) ?? { ok: true };
  }
}

class FakePerangkat implements IPerangkatPushRepository {
  dihapus: string[] = [];
  constructor(public perangkat: Record<string, PerangkatPush[]> = { "u-1": [{ fid: "fid-a", platform: "WEB" }] }) {}
  async simpan() {}
  async hapusMilik() {
    return true;
  }
  async hapus(fid: string) {
    this.dihapus.push(fid);
  }
  async listByUser(userId: string) {
    return this.perangkat[userId] ?? [];
  }
}

function setup(opts: {
  users?: User[];
  push?: FakePush;
  perangkat?: FakePerangkat;
  waDimatikan?: boolean;
  notifierGagal?: boolean;
  waSudahAda?: boolean;
} = {}) {
  let now = T0;
  const notif = new FakeNotifRepo();
  const outbox = new FakeOutbox();
  const terbitkan = new TerbitkanNotifikasi(notif.repo, outbox, () => now);
  const users = opts.users ?? [user("u-1")];
  const push = opts.push ?? new FakePush();
  const perangkat = opts.perangkat ?? new FakePerangkat();
  const waDibuat: CreateWaNotificationDTO[] = [];
  const waTerkirim: SendNotificationInput[] = [];
  const waRepo = {
    create: async (d: CreateWaNotificationDTO) => {
      waDibuat.push(d);
      return WaNotification.create({
        id: `wa-${waDibuat.length}`,
        reminderId: null,
        phone: d.phone,
        menaraPegawaiId: d.menaraPegawaiId,
        topic: d.topic,
        message: d.message,
        status: "QUEUED",
        idempotencyKey: d.idempotencyKey,
        lastError: null,
        sentAt: null,
        ticketId: d.ticketId ?? null,
        recipientUserId: d.recipientUserId ?? null,
        createdAt: T0,
        updatedAt: T0,
      });
    },
    findByIdempotencyKey: async () => (opts.waSudahAda ? ({} as WaNotification) : null),
    setReminderId: async () => undefined,
    markFailed: async () => undefined,
  } as unknown as IWaNotificationRepository;
  const notifier: INotifier = {
    send: async (input) => {
      if (opts.notifierGagal) throw new Error("Enqueue notifikasi gagal: gateway_unreachable");
      waTerkirim.push(input);
      return { id: `r-${waTerkirim.length}`, status: "QUEUED" };
    },
  };
  const pref: IPreferensiNotifikasiRepository = {
    ambil: async () => ({ waDimatikan: opts.waDimatikan ?? false }),
    ubah: async (_id, d) => d,
  };
  const userRepo = { findById: async (id: string) => users.find((u) => u.id === id) ?? null } as unknown as IUserRepository;
  const kirim = new KirimKirimanTertunda(
    outbox,
    notif.repo,
    perangkat,
    pref,
    userRepo,
    waRepo,
    push,
    notifier,
    "https://suaraku.example.go.id",
    () => now,
  );
  return {
    notif,
    outbox,
    terbitkan,
    kirim,
    push,
    perangkat,
    waDibuat,
    waTerkirim,
    setNow: (d: Date) => {
      now = d;
    },
  };
}

describe("TerbitkanNotifikasi", () => {
  it("membuat notifikasi aplikasi lalu mengantrekan push dan WA", async () => {
    const s = setup();
    const hasil = await s.terbitkan.execute([rencana()]);
    expect(hasil).toEqual({ notifikasi: 1, push: 1, wa: 1 });
    expect(s.notif.created[0]).toMatchObject({ userId: "u-1", ticketId: "t-1", teks: "Isi untuk aplikasi" });
    const [push, wa] = s.outbox.rows;
    expect(push).toMatchObject({ kanal: "PUSH", kunci: "tiket:t-1:status:SELESAI:1:push", notificationId: "n-1" });
    expect(wa).toMatchObject({ kanal: "WA", topik: "Layanan Tiket", mendesak: true, syaratBelumDibaca: false });
    expect(wa!.jadwalAt).toEqual(T0);
  });

  it("WA bertunda dijadwalkan sesudah jeda dan bersyarat belum dibaca", async () => {
    const s = setup();
    await s.terbitkan.execute([rencana({ wa: { teks: "x", wajib: false, mendesak: true, tundaMenit: 60 } })]);
    const wa = s.outbox.rows.find((r) => r.kanal === "WA")!;
    expect(wa.jadwalAt).toEqual(menit(60));
    expect(wa.syaratBelumDibaca).toBe(true);
  });

  it("kunci yang sudah ada tidak diantrekan lagi", async () => {
    const s = setup();
    await s.terbitkan.execute([rencana()]);
    const ulang = await s.terbitkan.execute([rencana()]);
    expect(ulang).toEqual({ notifikasi: 1, push: 0, wa: 0 });
    expect(s.outbox.rows).toHaveLength(2);
  });

  it("rencana tanpa push dan WA hanya membuat notifikasi aplikasi", async () => {
    const s = setup();
    expect(await s.terbitkan.execute([rencana({ push: null, wa: null })])).toEqual({ notifikasi: 1, push: 0, wa: 0 });
    expect(s.outbox.rows).toHaveLength(0);
  });
});

describe("KirimKirimanTertunda: push", () => {
  it("mengirim ke semua perangkat pengguna dengan id notifikasi untuk tanda dibaca", async () => {
    const perangkat = new FakePerangkat({ "u-1": [{ fid: "fid-a", platform: "WEB" }, { fid: "fid-b", platform: "ANDROID" }] });
    const s = setup({ perangkat });
    await s.terbitkan.execute([rencana({ wa: null })]);
    const res = await s.kirim.execute();
    assertOk(res);
    expect(res.value).toMatchObject({ diproses: 1, terkirim: 1 });
    expect(s.push.terkirim.map((p) => p.fid)).toEqual(["fid-a", "fid-b"]);
    expect(s.push.terkirim[0]).toMatchObject({ tautan: "/m/tiket/TKT-2026-0001", notificationId: "n-1" });
    expect(s.outbox.rows[0]!.status).toBe("TERKIRIM");
  });

  it("perangkat yang tidak terdaftar dihapus dan kiriman dilewati", async () => {
    const push = new FakePush();
    push.hasil.set("fid-a", { ok: false, tidakTerdaftar: true, kode: "UNREGISTERED" });
    const s = setup({ push });
    await s.terbitkan.execute([rencana({ wa: null })]);
    await s.kirim.execute();
    expect(s.perangkat.dihapus).toEqual(["fid-a"]);
    expect(s.outbox.rows[0]).toMatchObject({ status: "DILEWATI", alasan: "perangkat_tidak_terdaftar" });
  });

  it("galat sementara dicoba ulang dengan jeda, lalu GAGAL setelah batas", async () => {
    const push = new FakePush();
    push.hasil.set("fid-a", { ok: false, tidakTerdaftar: false, kode: "UNAVAILABLE" });
    const s = setup({ push });
    await s.terbitkan.execute([rencana({ wa: null })]);

    const pertama = await s.kirim.execute();
    assertOk(pertama);
    expect(pertama.value.dijadwalUlang).toBe(1);
    expect(s.outbox.rows[0]).toMatchObject({ status: "MENUNGGU", percobaan: 1 });
    expect(s.outbox.rows[0]!.jadwalAt).toEqual(menit(1));

    for (let i = 1; i < MAKS_PERCOBAAN_PUSH; i++) {
      s.setNow(menit(60 * i));
      await s.kirim.execute();
    }
    expect(s.outbox.rows[0]).toMatchObject({ status: "GAGAL", alasan: "UNAVAILABLE" });
  });

  it("dilewati bila push belum diatur atau pengguna tanpa perangkat", async () => {
    const a = setup({ push: new FakePush(false) });
    await a.terbitkan.execute([rencana({ wa: null })]);
    await a.kirim.execute();
    expect(a.outbox.rows[0]).toMatchObject({ status: "DILEWATI", alasan: "push_belum_diatur" });

    const b = setup({ perangkat: new FakePerangkat({}) });
    await b.terbitkan.execute([rencana({ wa: null })]);
    await b.kirim.execute();
    expect(b.outbox.rows[0]).toMatchObject({ status: "DILEWATI", alasan: "tanpa_perangkat" });
  });
});

describe("KirimKirimanTertunda: WA", () => {
  it("mengantrekan ke new-reminder dengan kunci idempotensi dari outbox", async () => {
    const s = setup();
    await s.terbitkan.execute([rencana({ push: null })]);
    await s.kirim.execute();
    expect(s.waTerkirim[0]).toMatchObject({
      message: "WA tanpa judul",
      topic: "Layanan Tiket",
      priority: "urgent",
      idempotencyKey: "suaraku:notif:tiket:t-1:status:SELESAI:1:wa",
      callbackUrl: "https://suaraku.example.go.id/api/webhooks/new-reminder",
    });
    expect(s.waDibuat[0]).toMatchObject({ ticketId: "t-1", recipientUserId: "u-1" });
    expect(s.outbox.rows[0]!.status).toBe("TERKIRIM");
  });

  it("WA balasan belum jatuh tempo tidak dikirim, lalu batal bila sudah dibaca", async () => {
    const s = setup();
    await s.terbitkan.execute([rencana({ push: null, wa: { teks: "x", wajib: false, mendesak: true, tundaMenit: 60 } })]);
    await s.kirim.execute();
    expect(s.waTerkirim).toHaveLength(0);

    s.notif.dibaca.add("n-1");
    s.setNow(menit(61));
    await s.kirim.execute();
    expect(s.waTerkirim).toHaveLength(0);
    expect(s.outbox.rows[0]).toMatchObject({ status: "DILEWATI", alasan: "sudah_dibaca" });
  });

  it("WA balasan yang masih belum dibaca terkirim setelah jeda", async () => {
    const s = setup();
    await s.terbitkan.execute([rencana({ push: null, wa: { teks: "x", wajib: false, mendesak: true, tundaMenit: 60 } })]);
    s.setNow(menit(60));
    await s.kirim.execute();
    expect(s.waTerkirim).toHaveLength(1);
  });

  it("pengguna yang mematikan WA dilewati, kecuali kiriman wajib", async () => {
    const a = setup({ waDimatikan: true });
    await a.terbitkan.execute([rencana({ push: null })]);
    await a.kirim.execute();
    expect(a.outbox.rows[0]).toMatchObject({ status: "DILEWATI", alasan: "wa_dimatikan" });

    const b = setup({ waDimatikan: true });
    await b.terbitkan.execute([rencana({ push: null, wa: { teks: "tugas", wajib: true, mendesak: true, tundaMenit: 0 } })]);
    await b.kirim.execute();
    expect(b.waTerkirim).toHaveLength(1);
  });

  it("pengguna nonaktif atau tanpa WA dilewati", async () => {
    const a = setup({ users: [user("u-1", { aktif: false })] });
    await a.terbitkan.execute([rencana({ push: null })]);
    await a.kirim.execute();
    expect(a.outbox.rows[0]!.alasan).toBe("pengguna_nonaktif");

    const b = setup({ users: [user("u-1", { nomorWa: null })] });
    await b.terbitkan.execute([rencana({ push: null })]);
    await b.kirim.execute();
    expect(b.outbox.rows[0]!.alasan).toBe("tanpa_nomor_wa");
  });

  it("gagal diantrekan → GAGAL tanpa percobaan ulang otomatis", async () => {
    const s = setup({ notifierGagal: true });
    await s.terbitkan.execute([rencana({ push: null })]);
    const res = await s.kirim.execute();
    assertOk(res);
    expect(res.value.gagal).toBe(1);
    expect(s.outbox.rows[0]).toMatchObject({ status: "GAGAL", alasan: "wa_gagal_diantrekan" });
  });

  it("baris yang diklaim ulang tidak mengirim WA kedua", async () => {
    const s = setup({ waSudahAda: true });
    await s.terbitkan.execute([rencana({ push: null })]);
    await s.kirim.execute();
    expect(s.waTerkirim).toHaveLength(0);
    expect(s.outbox.rows[0]).toMatchObject({ status: "TERKIRIM", alasan: "sudah_diantrekan" });
  });

  it("prioritas normal untuk kiriman yang tidak mendesak", async () => {
    const s = setup();
    await s.terbitkan.execute([rencana({ push: null, wa: { teks: "x", wajib: false, mendesak: false, tundaMenit: 0 } })]);
    await s.kirim.execute();
    expect(s.waTerkirim[0]!.priority).toBe("normal");
  });
});

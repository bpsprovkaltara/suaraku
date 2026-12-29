import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";

import { testDatabaseUrl } from "../helpers/integration-db";

const secret = "cron-notifikasi-integration-test";
const HARI = 24 * 60 * 60 * 1000;

describe("Outbox notifikasi dengan database uji", () => {
  let prisma: typeof import("@/infrastructure/database/prisma/client").prisma;
  let outbox: import("@/infrastructure/database/repositories/PrismaKirimanNotifikasiRepository").PrismaKirimanNotifikasiRepository;
  let tiketRepo: import("@/infrastructure/database/repositories/PrismaNotifikasiTiketRepository").PrismaNotifikasiTiketRepository;
  let perangkat: import("@/infrastructure/database/repositories/PrismaPerangkatPushRepository").PrismaPerangkatPushRepository;
  let preferensi: import("@/infrastructure/database/repositories/PrismaPreferensiNotifikasiRepository").PrismaPreferensiNotifikasiRepository;
  let runCron: typeof import("@/app/api/v1/cron/notifikasi/route").POST;
  const ids = { bidang: "", kategori: "", admin: "", pegawai: "", pelapor: "", tiket: "" };

  beforeAll(async () => {
    process.env.DATABASE_URL = testDatabaseUrl();
    process.env.CRON_SECRET = secret;
    // Tanpa kredensial: push dilewati, WA gagal diantrekan tanpa jaringan.
    delete process.env.FIREBASE_PROJECT_ID;
    delete process.env.NEW_REMINDER_BASE_URL;
    delete process.env.REMINDER_API_URL;
    ({ prisma } = await import("@/infrastructure/database/prisma/client"));
    ({ POST: runCron } = await import("@/app/api/v1/cron/notifikasi/route"));
    outbox = new (await import("@/infrastructure/database/repositories/PrismaKirimanNotifikasiRepository")).PrismaKirimanNotifikasiRepository();
    tiketRepo = new (await import("@/infrastructure/database/repositories/PrismaNotifikasiTiketRepository")).PrismaNotifikasiTiketRepository();
    perangkat = new (await import("@/infrastructure/database/repositories/PrismaPerangkatPushRepository")).PrismaPerangkatPushRepository();
    preferensi = new (await import("@/infrastructure/database/repositories/PrismaPreferensiNotifikasiRepository")).PrismaPreferensiNotifikasiRepository();

    const bidang = await prisma.bidang.create({
      data: { slug: "notif-uji", label: "Notif Uji", namaLengkap: "Bidang Notif Uji", color: "214 89% 45%" },
    });
    ids.bidang = bidang.id;
    ids.kategori = (await prisma.kategori.create({ data: { slug: "notif-uji", label: "Notif Uji", bidangId: bidang.id } })).id;
    const user = (username: string, roles: ("ADMIN" | "PEGAWAI")[], bidangId: string | null) =>
      prisma.user.create({ data: { nama: username, username, passwordHash: "hash", roles, bidangId } });
    ids.admin = (await user("admin.notif.uji", ["ADMIN"], bidang.id)).id;
    ids.pegawai = (await user("pegawai.notif.uji", ["PEGAWAI"], bidang.id)).id;
    ids.pelapor = (await user("pelapor.notif.uji", ["PEGAWAI"], null)).id;
    await prisma.user.create({
      data: { nama: "nonaktif", username: "nonaktif.notif.uji", passwordHash: "h", roles: ["PEGAWAI"], bidangId: bidang.id, aktif: false },
    });
    ids.tiket = (
      await prisma.ticket.create({
        data: {
          kode: "TKT-2099-9001",
          judul: "Uji notifikasi",
          deskripsi: "Deskripsi uji notifikasi.",
          kategoriId: ids.kategori,
          pelaporId: ids.pelapor,
          assigneeId: ids.pegawai,
          status: "SELESAI",
          diselesaikanAt: new Date(Date.now() - 8 * HARI),
        },
      })
    ).id;
  });

  afterAll(async () => {
    if (!prisma) return;
    const users = await prisma.user.findMany({ where: { username: { endsWith: ".notif.uji" } }, select: { id: true } });
    const userIds = users.map((u) => u.id);
    await prisma.kirimanNotifikasi.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.perangkatPush.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.waNotification.deleteMany({ where: { recipientUserId: { in: userIds } } });
    await prisma.ticket.deleteMany({ where: { kategoriId: ids.kategori } });
    await prisma.kategori.deleteMany({ where: { id: ids.kategori } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.bidang.deleteMany({ where: { id: ids.bidang } });
  });

  it("konteks tiket dan petugas bidang aktif dengan penanda admin", async () => {
    expect(await tiketRepo.konteks(ids.tiket)).toMatchObject({
      kode: "TKT-2099-9001",
      kategoriLabel: "Notif Uji",
      bidangId: ids.bidang,
      pelaporId: ids.pelapor,
      assigneeId: ids.pegawai,
      assigneeNama: "pegawai.notif.uji",
    });
    expect(await tiketRepo.konteks("tidak-ada")).toBeNull();
    const petugas = await tiketRepo.petugasBidang(ids.bidang);
    expect(petugas).toEqual([
      { id: ids.admin, admin: true },
      { id: ids.pegawai, admin: false },
    ]);
  });

  it("kunci outbox unik dan klaim hanya sekali", async () => {
    const now = new Date();
    const dasar = { kanal: "PUSH" as const, judul: "J", teks: "T", tautan: "/tiket/X", jadwalAt: now, userId: ids.admin };
    expect(await outbox.buat({ ...dasar, kunci: "uji:satu" })).toEqual({ id: expect.any(String) });
    expect(await outbox.buat({ ...dasar, kunci: "uji:satu" })).toBeNull();
    await outbox.buat({ ...dasar, kunci: "uji:nanti", jadwalAt: new Date(now.getTime() + HARI) });

    const [a, b] = await Promise.all([outbox.klaimJatuhTempo(now, 10), outbox.klaimJatuhTempo(now, 10)]);
    const diklaim = [...a, ...b].filter((k) => k.kunci.startsWith("uji:"));
    expect(diklaim.map((k) => k.kunci)).toEqual(["uji:satu"]);

    await outbox.jadwalUlang(diklaim[0]!.id, now, "UNAVAILABLE");
    const ulang = (await outbox.klaimJatuhTempo(now, 10)).filter((k) => k.kunci === "uji:satu");
    expect(ulang[0]?.percobaan).toBe(1);
    await outbox.selesai(ulang[0]!.id, "TERKIRIM", null, now);
    const row = await prisma.kirimanNotifikasi.findUniqueOrThrow({ where: { kunci: "uji:satu" } });
    expect(row).toMatchObject({ status: "TERKIRIM", percobaan: 2, terkirimAt: now });
  });

  it("klaim yang macet lebih dari 15 menit boleh diambil ulang", async () => {
    const lama = new Date(Date.now() - 20 * 60 * 1000);
    await prisma.kirimanNotifikasi.create({
      data: {
        kanal: "PUSH",
        kunci: "uji:macet",
        judul: "J",
        teks: "T",
        tautan: "/",
        userId: ids.admin,
        status: "MENGIRIM",
        diklaimAt: lama,
        jadwalAt: lama,
      },
    });
    const diklaim = (await outbox.klaimJatuhTempo(new Date(), 50)).map((k) => k.kunci);
    expect(diklaim).toContain("uji:macet");
  });

  it("perangkat berpindah pemilik dan hanya pemilik yang bisa menghapus", async () => {
    const now = new Date();
    await perangkat.simpan({ userId: ids.admin, fid: "fid-uji-12345", platform: "WEB", userAgent: "A" }, now);
    await perangkat.simpan({ userId: ids.pegawai, fid: "fid-uji-12345", platform: "ANDROID", userAgent: "B" }, now);
    expect(await perangkat.listByUser(ids.admin)).toEqual([]);
    expect(await perangkat.listByUser(ids.pegawai)).toEqual([{ fid: "fid-uji-12345", platform: "ANDROID" }]);
    expect(await perangkat.hapusMilik(ids.admin, "fid-uji-12345")).toBe(false);
    expect(await perangkat.hapusMilik(ids.pegawai, "fid-uji-12345")).toBe(true);
    await perangkat.hapus("fid-tidak-ada");
  });

  it("preferensi WA tersimpan di pengguna", async () => {
    expect(await preferensi.ambil(ids.pegawai)).toEqual({ waDimatikan: false });
    expect(await preferensi.ubah(ids.pegawai, { waDimatikan: true })).toEqual({ waDimatikan: true });
    expect(await preferensi.ambil("tidak-ada")).toBeNull();
  });

  it("cron menutup otomatis tiket SELESAI lebih dari 7 hari dan mengabari pelapor", async () => {
    const res = await runCron(
      new NextRequest("http://localhost/api/v1/cron/notifikasi", { method: "POST", headers: { "x-cron-secret": secret } }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).data.konfirmasi.ditutup).toBeGreaterThanOrEqual(1);

    const tiket = await prisma.ticket.findUniqueOrThrow({ where: { id: ids.tiket }, include: { events: true } });
    expect(tiket.status).toBe("DITUTUP");
    expect(tiket.rating).toBeNull();
    expect(tiket.events.map((e) => e.tipe)).toContain("TUTUP");
    const notif = await prisma.notification.findMany({ where: { ticketId: ids.tiket } });
    expect(notif.map((n) => n.userId).sort()).toEqual([ids.pegawai, ids.pelapor].sort());

    // Klaim kedua tidak menutup ulang.
    expect(await tiketRepo.tutupOtomatis(ids.tiket, "x", new Date())).toBe(false);
  });

  it("pengingat konfirmasi diklaim sekali", async () => {
    const t = await prisma.ticket.create({
      data: {
        kode: "TKT-2099-9002",
        judul: "Uji pengingat",
        deskripsi: "Deskripsi uji pengingat.",
        kategoriId: ids.kategori,
        pelaporId: ids.pelapor,
        status: "SELESAI",
        diselesaikanAt: new Date(Date.now() - 4 * HARI),
      },
    });
    const daftar = await tiketRepo.menungguKonfirmasi(new Date(Date.now() - 3 * HARI), 50);
    expect(daftar.map((d) => d.id)).toContain(t.id);
    const now = new Date();
    expect(await tiketRepo.klaimPengingatKonfirmasi(t.id, now)).toBe(true);
    expect(await tiketRepo.klaimPengingatKonfirmasi(t.id, now)).toBe(false);
  });
});

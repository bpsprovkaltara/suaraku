import { afterAll, beforeAll, describe, expect, it, setSystemTime } from "bun:test";

import { testDatabaseUrl } from "../helpers/integration-db";

describe("Keutuhan data dengan database uji", () => {
  let prisma: typeof import("@/infrastructure/database/prisma/client").prisma;
  let users: import("@/infrastructure/database/repositories/PrismaUserRepository").PrismaUserRepository;
  let tickets: import("@/infrastructure/database/repositories/PrismaTicketRepository").PrismaTicketRepository;
  let aspirasi: import("@/infrastructure/database/repositories/PrismaAspirasiRepository").PrismaAspirasiRepository;
  let anon: import("@/infrastructure/database/repositories/PrismaAnonFeedbackRepository").PrismaAnonFeedbackRepository;
  const ids = { bidang: "", kategori: "", pelapor: "" };
  const tahun = new Date().getFullYear();

  const buatTiket = (judul = "Printer lantai dua macet") =>
    tickets.create({
      judul,
      deskripsi: "Printer tidak menarik kertas sejak pagi.",
      prioritas: "SEDANG",
      lokasi: null,
      kategoriId: ids.kategori,
      pelaporId: ids.pelapor,
      tenggatAt: null,
    });
  const buatAspirasi = () =>
    aspirasi.create({
      judul: "Tambah dispenser air",
      deskripsi: "Mohon ditambah dispenser di lantai tiga.",
      lokasi: null,
      pelaporId: ids.pelapor,
    });
  const nomor = (kode: string) => Number(kode.split("-")[2]);

  beforeAll(async () => {
    process.env.DATABASE_URL = testDatabaseUrl();
    ({ prisma } = await import("@/infrastructure/database/prisma/client"));
    const repo = "@/infrastructure/database/repositories";
    users = new (await import(`${repo}/PrismaUserRepository`)).PrismaUserRepository();
    tickets = new (await import(`${repo}/PrismaTicketRepository`)).PrismaTicketRepository();
    aspirasi = new (await import(`${repo}/PrismaAspirasiRepository`)).PrismaAspirasiRepository();
    anon = new (await import(`${repo}/PrismaAnonFeedbackRepository`)).PrismaAnonFeedbackRepository();

    ids.bidang = (
      await prisma.bidang.create({
        data: { slug: "data-uji", label: "Data Uji", namaLengkap: "Bidang Data Uji", color: "214 89% 45%" },
      })
    ).id;
    ids.kategori = (
      await prisma.kategori.create({ data: { slug: "data-uji", label: "Data Uji", bidangId: ids.bidang } })
    ).id;
    ids.pelapor = (
      await users.create({
        nama: "Pelapor Data",
        username: "pelapor.data.uji",
        passwordHash: "hash",
        roles: ["PEGAWAI"],
        bidangId: ids.bidang,
        inisial: "PD",
        unitKerja: "Umum",
        nipBps: "340000001",
      })
    ).id;
  });

  afterAll(async () => {
    setSystemTime();
    if (!prisma) return;
    await prisma.ticket.deleteMany({ where: { kategoriId: ids.kategori } });
    await prisma.aspirasi.deleteMany({ where: { pelaporId: ids.pelapor } });
    await prisma.anonFeedback.deleteMany({ where: { isi: { startsWith: "[uji-data]" } } });
    await prisma.user.deleteMany({ where: { id: ids.pelapor } });
    await prisma.kategori.deleteMany({ where: { id: ids.kategori } });
    await prisma.bidang.deleteMany({ where: { id: ids.bidang } });
  });

  it("field yang tidak dikirim tetap, sedangkan null mengosongkan kolom", async () => {
    const tetap = await users.update(ids.pelapor, { nama: "Pelapor Data" });
    expect(tetap.toJSON()).toMatchObject({ bidangId: ids.bidang, inisial: "PD", unitKerja: "Umum", nipBps: "340000001" });

    await users.update(ids.pelapor, { bidangId: null, inisial: null, unitKerja: null, nipBps: null });
    const kosong = await users.findById(ids.pelapor);
    expect(kosong?.toJSON()).toMatchObject({ bidangId: null, inisial: null, unitKerja: null, nipBps: null });
  });

  it("tiket dan aspirasi yang dibuat bersamaan mendapat nomor berbeda", async () => {
    const t = await Promise.all(Array.from({ length: 8 }, () => buatTiket()));
    expect(new Set(t.map((x) => x.kode)).size).toBe(8);
    const a = await Promise.all(Array.from({ length: 8 }, () => buatAspirasi()));
    expect(new Set(a.map((x) => x.toJSON().kode)).size).toBe(8);
  });

  it("nomor tiket yang dihapus tidak dipakai lagi", async () => {
    const lama = await buatTiket();
    await tickets.delete(lama.id);
    expect(nomor((await buatTiket()).kode)).toBe(nomor(lama.kode) + 1);
  });

  it("nomor berlanjut melewati 9999 dan mengikuti tiket yang ditulis di luar repositori", async () => {
    const luar = await buatTiket();
    await prisma.ticket.update({ where: { id: luar.id }, data: { kode: `TKT-${tahun}-9999` } });
    expect((await buatTiket()).kode).toBe(`TKT-${tahun}-10000`);
    expect((await buatTiket()).kode).toBe(`TKT-${tahun}-10001`);
  });

  it("id masukan anonim acak, tidak memuat waktu kirim", async () => {
    await anon.create({ isi: "[uji-data] lampu parkir mati" });
    const row = await prisma.anonFeedback.findFirstOrThrow({ where: { isi: { startsWith: "[uji-data]" } } });
    expect(row.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("masukan anonim pagi hari WITA tercatat pada tanggal WITA", async () => {
    const tz = process.env.TZ;
    process.env.TZ = "Asia/Makassar";
    setSystemTime(new Date("2026-12-31T23:30:00Z")); // 1 Januari 2027 pukul 07.30 WITA
    try {
      const f = await anon.create({ isi: "[uji-data] pagi hari" });
      expect(f.toPublicView().createdAt.toISOString()).toBe("2027-01-01T00:00:00.000Z");
    } finally {
      setSystemTime();
      if (tz === undefined) delete process.env.TZ;
      else process.env.TZ = tz;
    }
  });
});

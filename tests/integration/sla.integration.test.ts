import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";

import { testDatabaseUrl } from "../helpers/integration-db";

const secret = "cron-sla-integration-test";
const JAM = 60 * 60 * 1000;

function cronRequest() {
  return new NextRequest("http://localhost/api/v1/cron/tickets/sla", {
    method: "POST",
    headers: { "x-cron-secret": secret },
  });
}

describe("SLA tiket dengan database uji", () => {
  let prisma: typeof import("@/infrastructure/database/prisma/client").prisma;
  let runCron: typeof import("@/app/api/v1/cron/tickets/sla/route").POST;
  let ticketRepo: import("@/infrastructure/database/repositories/PrismaTicketRepository").PrismaTicketRepository;
  let kategoriRepo: import("@/infrastructure/database/repositories/PrismaKategoriRepository").PrismaKategoriRepository;
  const ids = { bidang: "", kategori: "", admin: "", pelapor: "" };

  beforeAll(async () => {
    process.env.DATABASE_URL = testDatabaseUrl();
    process.env.CRON_SECRET = secret;
    ({ prisma } = await import("@/infrastructure/database/prisma/client"));
    ({ POST: runCron } = await import("@/app/api/v1/cron/tickets/sla/route"));
    const { PrismaTicketRepository } = await import("@/infrastructure/database/repositories/PrismaTicketRepository");
    const { PrismaKategoriRepository } = await import("@/infrastructure/database/repositories/PrismaKategoriRepository");
    ticketRepo = new PrismaTicketRepository();
    kategoriRepo = new PrismaKategoriRepository();

    const bidang = await prisma.bidang.create({
      data: { slug: "sla-uji", label: "SLA Uji", namaLengkap: "Bidang SLA Uji", color: "214 89% 45%" },
    });
    ids.bidang = bidang.id;
    ids.kategori = (await kategoriRepo.create({ slug: "sla-uji", label: "SLA Uji", bidangId: bidang.id, slaJam: 8 })).id;
    ids.admin = (
      await prisma.user.create({
        data: { nama: "Petugas SLA", username: "petugas.sla.uji", passwordHash: "hash", roles: ["ADMIN"], bidangId: bidang.id },
      })
    ).id;
    ids.pelapor = (
      await prisma.user.create({
        data: { nama: "Pelapor SLA", username: "pelapor.sla.uji", passwordHash: "hash", roles: ["PEGAWAI"] },
      })
    ).id;
  });

  afterAll(async () => {
    if (!prisma) return;
    await prisma.notification.deleteMany({ where: { userId: { in: [ids.admin, ids.pelapor] } } });
    await prisma.ticket.deleteMany({ where: { kategoriId: ids.kategori } });
    await prisma.kategori.deleteMany({ where: { id: ids.kategori } });
    await prisma.user.deleteMany({ where: { id: { in: [ids.admin, ids.pelapor] } } });
    await prisma.bidang.deleteMany({ where: { id: ids.bidang } });
  });

  it("kategori menyimpan, mempertahankan, dan menghapus target SLA", async () => {
    expect((await kategoriRepo.update(ids.kategori, { label: "SLA Uji" })).slaJam).toBe(8);
    expect((await kategoriRepo.update(ids.kategori, { slaJam: null })).slaJam).toBeNull();
    expect((await kategoriRepo.update(ids.kategori, { slaJam: 8 })).slaJam).toBe(8);
  });

  it("tiket membawa tenggat dan menjeda jam saat tertunda", async () => {
    const tenggat = new Date(Date.now() + 8 * JAM);
    const ticket = await ticketRepo.create({
      judul: "Proyektor ruang rapat mati",
      deskripsi: "Proyektor tidak menyala sejak pagi tadi.",
      prioritas: "SEDANG",
      lokasi: null,
      kategoriId: ids.kategori,
      pelaporId: ids.pelapor,
      tenggatAt: tenggat,
    });
    const jeda = new Date();
    await ticketRepo.applyStatusChange(
      ticket.id,
      "TERTUNDA",
      { tipe: "STATUS", teks: "Status diubah menjadi Tertunda.", userId: ids.admin },
      { tertundaSejak: jeda },
    );
    const ctx = await ticketRepo.findContextById(ticket.id);
    expect(ctx).toMatchObject({ status: "TERTUNDA", tenggatAt: tenggat, tertundaSejak: jeda });

    const detail = await ticketRepo.getDetailByKode(ticket.kode);
    expect(detail?.sla).toEqual({
      mulaiAt: expect.any(String),
      tenggatAt: tenggat.toISOString(),
      tertundaSejak: jeda.toISOString(),
      diselesaikanAt: null,
    });
  });

  it("cron menandai tiket lewat tenggat sekali dan memberi tahu petugas bidang", async () => {
    const ticket = await ticketRepo.create({
      judul: "Jaringan lantai dua terputus",
      deskripsi: "Semua komputer di lantai dua tidak bisa terhubung.",
      prioritas: "TINGGI",
      lokasi: null,
      kategoriId: ids.kategori,
      pelaporId: ids.pelapor,
      tenggatAt: new Date(Date.now() - JAM),
    });

    const first = await runCron(cronRequest());
    expect(first.status).toBe(200);
    expect((await first.json()).data.terlampaui).toBeGreaterThanOrEqual(1);

    const row = await prisma.ticket.findUniqueOrThrow({ where: { id: ticket.id } });
    expect(row.slaTerlampauiAt).toBeInstanceOf(Date);
    expect(row.slaMendekatiAt).toBeInstanceOf(Date);
    expect(row.slaPengingatKe).toBe(0);

    const notifs = () => prisma.notification.findMany({ where: { ticketId: ticket.id } });
    expect((await notifs()).map((n) => n.userId)).toEqual([ids.admin]);

    // Jalan kedua langsung sesudahnya tidak mengirim ulang.
    expect((await runCron(cronRequest())).status).toBe(200);
    expect(await notifs()).toHaveLength(1);
  });
});

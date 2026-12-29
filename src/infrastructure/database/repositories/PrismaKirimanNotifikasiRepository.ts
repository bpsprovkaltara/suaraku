import type {
  BuatKirimanDTO,
  IKirimanNotifikasiRepository,
  Kiriman,
} from "@/core/repositories/IKirimanNotifikasiRepository";
import { Prisma, type KirimanNotifikasi } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

/** Klaim MENGIRIM lebih tua dari ini dianggap macet dan boleh diambil ulang. */
const KLAIM_MACET_MS = 15 * 60 * 1000;

function toKiriman(r: KirimanNotifikasi): Kiriman {
  return {
    id: r.id,
    kanal: r.kanal,
    kunci: r.kunci,
    judul: r.judul,
    teks: r.teks,
    tautan: r.tautan,
    topik: r.topik,
    mendesak: r.mendesak,
    wajib: r.wajib,
    syaratBelumDibaca: r.syaratBelumDibaca,
    percobaan: r.percobaan,
    userId: r.userId,
    notificationId: r.notificationId,
    ticketId: r.ticketId,
  };
}

export class PrismaKirimanNotifikasiRepository implements IKirimanNotifikasiRepository {
  async buat(data: BuatKirimanDTO): Promise<{ id: string } | null> {
    try {
      const row = await prisma.kirimanNotifikasi.create({
        data: {
          kanal: data.kanal,
          kunci: data.kunci,
          judul: data.judul,
          teks: data.teks,
          tautan: data.tautan,
          topik: data.topik ?? null,
          mendesak: data.mendesak ?? false,
          wajib: data.wajib ?? false,
          syaratBelumDibaca: data.syaratBelumDibaca ?? false,
          jadwalAt: data.jadwalAt,
          userId: data.userId,
          notificationId: data.notificationId ?? null,
          ticketId: data.ticketId ?? null,
        },
        select: { id: true },
      });
      return row;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return null;
      throw e;
    }
  }

  async klaimJatuhTempo(now: Date, limit: number): Promise<Kiriman[]> {
    const macet = new Date(now.getTime() - KLAIM_MACET_MS);
    const calon = await prisma.kirimanNotifikasi.findMany({
      where: {
        OR: [
          { status: "MENUNGGU", jadwalAt: { lte: now } },
          { status: "MENGIRIM", diklaimAt: { lt: macet } },
        ],
      },
      orderBy: { jadwalAt: "asc" },
      take: limit,
    });

    const diklaim: Kiriman[] = [];
    for (const row of calon) {
      // Bersyarat pada status (dan waktu klaim lama) yang dibaca: hanya satu
      // pengirim yang berhasil mengubah baris ini.
      const { count } = await prisma.kirimanNotifikasi.updateMany({
        where: { id: row.id, status: row.status, diklaimAt: row.diklaimAt },
        data: { status: "MENGIRIM", diklaimAt: now },
      });
      if (count === 1) diklaim.push(toKiriman(row));
    }
    return diklaim;
  }

  async selesai(id: string, status: "TERKIRIM" | "GAGAL" | "DILEWATI", alasan: string | null, now: Date): Promise<void> {
    await prisma.kirimanNotifikasi.update({
      where: { id },
      data: {
        status,
        alasan,
        percobaan: { increment: 1 },
        terkirimAt: status === "TERKIRIM" ? now : null,
      },
    });
  }

  async jadwalUlang(id: string, jadwalAt: Date, alasan: string): Promise<void> {
    await prisma.kirimanNotifikasi.update({
      where: { id },
      data: { status: "MENUNGGU", jadwalAt, alasan, diklaimAt: null, percobaan: { increment: 1 } },
    });
  }
}

import type {
  INotifikasiTiketRepository,
  KonteksNotifTiket,
  PetugasBidang,
  TiketMenungguKonfirmasi,
} from "@/core/repositories/INotifikasiTiketRepository";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaNotifikasiTiketRepository implements INotifikasiTiketRepository {
  async konteks(ticketId: string): Promise<KonteksNotifTiket | null> {
    const row = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: {
        id: true,
        kode: true,
        judul: true,
        prioritas: true,
        status: true,
        pelaporId: true,
        assigneeId: true,
        assignee: { select: { nama: true } },
        kategori: { select: { label: true, bidangId: true } },
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      kode: row.kode,
      judul: row.judul,
      prioritas: row.prioritas,
      status: row.status,
      kategoriLabel: row.kategori.label,
      bidangId: row.kategori.bidangId,
      pelaporId: row.pelaporId,
      assigneeId: row.assigneeId,
      assigneeNama: row.assignee?.nama ?? null,
    };
  }

  async petugasBidang(bidangId: string): Promise<PetugasBidang[]> {
    const rows = await prisma.user.findMany({
      where: { bidangId, aktif: true },
      select: { id: true, roles: true },
      orderBy: { nama: "asc" },
    });
    return rows.map((r) => ({ id: r.id, admin: r.roles.includes("ADMIN") }));
  }

  async menungguKonfirmasi(selesaiSebelum: Date, limit: number): Promise<TiketMenungguKonfirmasi[]> {
    const rows = await prisma.ticket.findMany({
      where: { status: "SELESAI", diselesaikanAt: { not: null, lte: selesaiSebelum } },
      select: { id: true, diselesaikanAt: true, pengingatKonfirmasiAt: true },
      orderBy: { diselesaikanAt: "asc" },
      take: limit,
    });
    return rows.map((r) => ({
      id: r.id,
      diselesaikanAt: r.diselesaikanAt!,
      pengingatKonfirmasiAt: r.pengingatKonfirmasiAt,
    }));
  }

  async klaimPengingatKonfirmasi(ticketId: string, now: Date): Promise<boolean> {
    const { count } = await prisma.ticket.updateMany({
      where: { id: ticketId, status: "SELESAI", pengingatKonfirmasiAt: null },
      data: { pengingatKonfirmasiAt: now },
    });
    return count === 1;
  }

  async tutupOtomatis(ticketId: string, teks: string, now: Date): Promise<boolean> {
    return prisma.$transaction(async (tx) => {
      const { count } = await tx.ticket.updateMany({
        where: { id: ticketId, status: "SELESAI" },
        data: { status: "DITUTUP" },
      });
      if (count !== 1) return false;
      await tx.ticketEvent.create({ data: { ticketId, tipe: "TUTUP", teks, createdAt: now } });
      return true;
    });
  }
}

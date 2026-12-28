import type { Priority, TicketStatus } from "@/core/entities/enums";
import type { ITicketSlaRepository, SlaCandidate } from "@/core/repositories/ITicketSlaRepository";
import {
  PENGINGAT_MAKS,
  STATUS_SLA_BERJALAN,
  type SlaAksi,
} from "@/core/services/tickets/sla-policy";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaTicketSlaRepository implements ITicketSlaRepository {
  async listCandidates(limit: number): Promise<SlaCandidate[]> {
    const rows = await prisma.ticket.findMany({
      where: {
        status: { in: [...STATUS_SLA_BERJALAN] },
        tenggatAt: { not: null },
        OR: [
          { slaMendekatiAt: null },
          { slaTerlampauiAt: null },
          { slaPengingatKe: { lt: PENGINGAT_MAKS } },
        ],
      },
      orderBy: { tenggatAt: "asc" },
      take: limit,
      select: {
        id: true,
        kode: true,
        judul: true,
        status: true,
        prioritas: true,
        assigneeId: true,
        createdAt: true,
        tenggatAt: true,
        slaMendekatiAt: true,
        slaTerlampauiAt: true,
        slaPengingatKe: true,
        slaPengingatAt: true,
        kategori: { select: { bidangId: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      kode: r.kode,
      judul: r.judul,
      status: r.status as TicketStatus,
      prioritas: r.prioritas as Priority,
      bidangId: r.kategori.bidangId,
      assigneeId: r.assigneeId,
      mulaiAt: r.createdAt,
      tenggatAt: r.tenggatAt!,
      slaMendekatiAt: r.slaMendekatiAt,
      slaTerlampauiAt: r.slaTerlampauiAt,
      slaPengingatKe: r.slaPengingatKe,
      slaPengingatAt: r.slaPengingatAt,
    }));
  }

  async claim(c: SlaCandidate, aksi: Exclude<SlaAksi, null>, now: Date): Promise<boolean> {
    const open = { id: c.id, status: { in: [...STATUS_SLA_BERJALAN] } };
    const res =
      aksi === "MENDEKATI"
        ? await prisma.ticket.updateMany({
            where: { ...open, slaMendekatiAt: null },
            data: { slaMendekatiAt: now },
          })
        : aksi === "TERLAMPAUI"
          ? await prisma.ticket.updateMany({
              where: { ...open, slaTerlampauiAt: null },
              // Isi slaMendekatiAt juga agar tiket yang jatah pengingatnya habis
              // keluar dari daftar kandidat (tidak menyesaki batas `take`).
              data: { slaTerlampauiAt: now, slaPengingatAt: now, slaMendekatiAt: c.slaMendekatiAt ?? now },
            })
          : await prisma.ticket.updateMany({
              where: { ...open, slaPengingatKe: c.slaPengingatKe },
              data: { slaPengingatKe: c.slaPengingatKe + 1, slaPengingatAt: now },
            });
    return res.count === 1;
  }
}

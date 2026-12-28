import type { Priority, Role, TicketStatus } from "@/core/entities/enums";
import { highestRole } from "@/core/entities/role-priority";
import { Ticket } from "@/core/entities/Ticket";
import type {
  AnalyticsOverview,
  AttachmentRecord,
  CreateAttachmentDTO,
  CreateTicketDTO,
  InboxStats,
  ITicketRepository,
  MonthlyReport,
  TicketAttachmentDTO,
  TicketContext,
  TicketDetailDTO,
  TicketEventInput,
  TicketInboxFilter,
  TicketMineFilter,
  PaginatedResult,
  TicketRowDTO,
  TicketSlaDTO,
  UpdateTicketDTO,
} from "@/core/repositories/ITicketRepository";
import { Prisma } from "@/generated/prisma/client";
import { ConflictError } from "@/core/errors";
import { prisma } from "@/infrastructure/database/prisma/client";
import {
  avgDays,
  avgDaysFromSpans,
  countByMonth,
  lastNMonths,
} from "@/core/services/tickets/analytics-math";
import type { SlaPatch } from "@/core/services/tickets/sla-policy";

const KATEGORI_SELECT = {
  select: { slug: true, label: true, icon: true, bidang: { select: { color: true } } },
} as const;

const ASSIGNEE_SELECT = {
  select: { nama: true, inisial: true, bidang: { select: { color: true } } },
} as const;

const ROW_SELECT = {
  id: true,
  kode: true,
  judul: true,
  status: true,
  prioritas: true,
  updatedAt: true,
  rating: true,
  createdAt: true,
  tenggatAt: true,
  tertundaSejak: true,
  diselesaikanAt: true,
  kategori: KATEGORI_SELECT,
  assignee: ASSIGNEE_SELECT,
} as const;

type RawKategori = { slug: string; label: string; icon: string | null; bidang: { color: string } };
type RawAssignee = { nama: string; inisial: string | null; bidang: { color: string } | null } | null;

function mapKategori(k: RawKategori): TicketRowDTO["kategori"] {
  return { slug: k.slug, label: k.label, icon: k.icon, bidangColor: k.bidang.color };
}

function mapAssignee(a: RawAssignee): TicketRowDTO["assignee"] {
  if (!a) return null;
  return { inisial: a.inisial, nama: a.nama, bidangColor: a.bidang?.color ?? null };
}

type RawRow = {
  id: string;
  kode: string;
  judul: string;
  status: string;
  prioritas: string;
  updatedAt: Date;
  rating: number | null;
  createdAt: Date;
  tenggatAt: Date | null;
  tertundaSejak: Date | null;
  diselesaikanAt: Date | null;
  kategori: RawKategori;
  assignee: RawAssignee;
};

function mapSla(t: {
  createdAt: Date;
  tenggatAt: Date | null;
  tertundaSejak: Date | null;
  diselesaikanAt: Date | null;
}): TicketSlaDTO | null {
  if (!t.tenggatAt) return null;
  return {
    mulaiAt: t.createdAt.toISOString(),
    tenggatAt: t.tenggatAt.toISOString(),
    tertundaSejak: t.tertundaSejak?.toISOString() ?? null,
    diselesaikanAt: t.diselesaikanAt?.toISOString() ?? null,
  };
}

function mapRow(t: RawRow): TicketRowDTO {
  return {
    id: t.id,
    kode: t.kode,
    judul: t.judul,
    status: t.status as TicketStatus,
    prioritas: t.prioritas as Priority,
    updatedAt: t.updatedAt.toISOString(),
    rating: t.rating,
    kategori: mapKategori(t.kategori),
    assignee: mapAssignee(t.assignee),
    sla: mapSla(t),
  };
}

/** ADMIN scope → only their bidang; null → all bidang (super/pimpinan). */
function bidangScope(bidangId: string | null) {
  return bidangId ? { kategori: { bidangId } } : {};
}

function buildInboxWhere(bidangId: string | null, filter?: TicketInboxFilter) {
  const kategori = {
    ...(bidangId ? { bidangId } : {}),
    ...(filter?.kategoriSlug ? { slug: filter.kategoriSlug } : {}),
  };

  const where: {
    kategori?: typeof kategori;
    status?: TicketStatus | { in: TicketStatus[] } | { not: TicketStatus };
    assigneeId?: null;
    OR?: Array<{ judul?: { contains: string; mode: "insensitive" }; kode?: { contains: string; mode: "insensitive" } }>;
  } = {
    ...(Object.keys(kategori).length ? { kategori } : {}),
  };

  if (filter?.status) {
    where.status = filter.status;
  } else if (filter?.statusIn?.length) {
    where.status = { in: filter.statusIn };
  } else if (filter?.statusNot) {
    where.status = { not: filter.statusNot };
  }

  if (filter?.assignee === "none") {
    where.assigneeId = null;
    if (!filter.status && !filter.statusIn?.length) {
      where.status = { not: "DITUTUP" };
    }
  }

  const q = filter?.search?.trim();
  if (q) {
    where.OR = [
      { judul: { contains: q, mode: "insensitive" } },
      { kode: { contains: q, mode: "insensitive" } },
    ];
  }

  return where;
}

export class PrismaTicketRepository implements ITicketRepository {
  // ── writes ─────────────────────────────────────────────────────────────────
  private async nextKode(year: number): Promise<string> {
    const prefix = `TKT-${year}-`;
    const last = await prisma.ticket.findFirst({
      where: { kode: { startsWith: prefix } },
      orderBy: { kode: "desc" },
      select: { kode: true },
    });
    const n = last ? parseInt(last.kode.slice(prefix.length), 10) + 1 : 1;
    return prefix + String(n).padStart(4, "0");
  }

  async create(data: CreateTicketDTO): Promise<Ticket> {
    const kode = await this.nextKode(new Date().getFullYear());
    const row = await prisma.ticket.create({
      data: {
        kode,
        judul: data.judul,
        deskripsi: data.deskripsi,
        prioritas: data.prioritas,
        lokasi: data.lokasi,
        kategoriId: data.kategoriId,
        pelaporId: data.pelaporId,
        tenggatAt: data.tenggatAt,
        events: { create: { tipe: "BUAT", teks: "Tiket dibuat.", userId: data.pelaporId } },
      },
    });
    return Ticket.create({
      id: row.id,
      kode: row.kode,
      judul: row.judul,
      deskripsi: row.deskripsi,
      prioritas: row.prioritas as Priority,
      status: row.status as TicketStatus,
      lokasi: row.lokasi,
      rating: row.rating,
      ulasan: row.ulasan,
      views: row.views,
      kategoriId: row.kategoriId,
      pelaporId: row.pelaporId,
      assigneeId: row.assigneeId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  private readonly CONTEXT_SELECT = {
    id: true,
    kode: true,
    status: true,
    pelaporId: true,
    assigneeId: true,
    createdAt: true,
    tenggatAt: true,
    tertundaSejak: true,
    diselesaikanAt: true,
    kategori: { select: { bidangId: true } },
  } as const;

  private toContext(t: {
    id: string;
    kode: string;
    status: string;
    pelaporId: string;
    assigneeId: string | null;
    createdAt: Date;
    tenggatAt: Date | null;
    tertundaSejak: Date | null;
    diselesaikanAt: Date | null;
    kategori: { bidangId: string };
  }): TicketContext {
    return {
      id: t.id,
      kode: t.kode,
      status: t.status as TicketStatus,
      pelaporId: t.pelaporId,
      assigneeId: t.assigneeId,
      bidangId: t.kategori.bidangId,
      createdAt: t.createdAt,
      tenggatAt: t.tenggatAt,
      tertundaSejak: t.tertundaSejak,
      diselesaikanAt: t.diselesaikanAt,
    };
  }

  async findContextByKode(kode: string): Promise<TicketContext | null> {
    const t = await prisma.ticket.findUnique({ where: { kode }, select: this.CONTEXT_SELECT });
    return t ? this.toContext(t) : null;
  }

  async findContextById(id: string): Promise<TicketContext | null> {
    const t = await prisma.ticket.findUnique({ where: { id }, select: this.CONTEXT_SELECT });
    return t ? this.toContext(t) : null;
  }

  async applyStatusChange(
    id: string,
    next: TicketStatus,
    event: TicketEventInput,
    sla: SlaPatch = {},
  ): Promise<void> {
    await prisma.$transaction([
      prisma.ticket.update({ where: { id }, data: { status: next, ...sla } }),
      prisma.ticketEvent.create({ data: { ticketId: id, ...event } }),
    ]);
  }

  async assign(id: string, assigneeId: string, event: TicketEventInput): Promise<void> {
    await prisma.$transaction([
      prisma.ticket.update({ where: { id }, data: { assigneeId } }),
      prisma.ticketEvent.create({ data: { ticketId: id, ...event } }),
    ]);
  }

  async addEvent(id: string, event: TicketEventInput): Promise<string> {
    const row = await prisma.ticketEvent.create({
      data: { ticketId: id, ...event },
      select: { id: true },
    });
    return row.id;
  }

  async hasHandlerReply(ticketId: string, pelaporId: string): Promise<boolean> {
    const count = await prisma.ticketEvent.count({
      where: {
        ticketId,
        tipe: "KOMENTAR",
        userId: { not: null, notIn: [pelaporId] },
      },
    });
    return count > 0;
  }

  async findEventById(id: string): Promise<{ id: string; ticketId: string } | null> {
    return prisma.ticketEvent.findUnique({
      where: { id },
      select: { id: true, ticketId: true },
    });
  }

  async close(
    id: string,
    data: { rating: number; ulasan: string | null },
    event: TicketEventInput,
  ): Promise<void> {
    await prisma.$transaction([
      prisma.ticket.update({
        where: { id },
        data: { status: "DITUTUP", rating: data.rating, ulasan: data.ulasan },
      }),
      prisma.ticketEvent.create({ data: { ticketId: id, ...event } }),
    ]);
  }

  async addAttachment(ticketId: string, data: CreateAttachmentDTO): Promise<TicketAttachmentDTO> {
    const row = await prisma.attachment.create({
      data: {
        ticketId,
        namaFile: data.namaFile,
        path: data.path,
        mime: data.mime,
        size: data.size,
        uploadedById: data.uploadedById,
        eventId: data.eventId ?? null,
      },
      select: {
        id: true,
        namaFile: true,
        mime: true,
        size: true,
        createdAt: true,
        uploadedBy: { select: { nama: true, inisial: true } },
      },
    });
    return {
      id: row.id,
      namaFile: row.namaFile,
      mime: row.mime,
      size: row.size,
      createdAt: row.createdAt.toISOString(),
      uploadedBy: row.uploadedBy
        ? { nama: row.uploadedBy.nama, inisial: row.uploadedBy.inisial }
        : null,
    };
  }

  async countAttachments(ticketId: string): Promise<number> {
    return prisma.attachment.count({ where: { ticketId } });
  }

  async findAttachmentById(id: string): Promise<AttachmentRecord | null> {
    const row = await prisma.attachment.findUnique({
      where: { id },
      select: {
        id: true,
        namaFile: true,
        path: true,
        mime: true,
        size: true,
        createdAt: true,
        ticketId: true,
        uploadedBy: { select: { nama: true, inisial: true } },
        ticket: {
          select: {
            kode: true,
            pelaporId: true,
            kategori: { select: { bidangId: true } },
          },
        },
      },
    });
    if (!row || !row.ticketId || !row.ticket) return null;
    return {
      id: row.id,
      namaFile: row.namaFile,
      path: row.path,
      mime: row.mime,
      size: row.size,
      createdAt: row.createdAt.toISOString(),
      uploadedBy: row.uploadedBy
        ? { nama: row.uploadedBy.nama, inisial: row.uploadedBy.inisial }
        : null,
      ticketId: row.ticketId,
      ticketKode: row.ticket.kode,
      pelaporId: row.ticket.pelaporId,
      bidangId: row.ticket.kategori.bidangId,
    };
  }

  // ── reads ────────────────────────────────────────────────────────────────
  async getDetailByKode(kode: string): Promise<TicketDetailDTO | null> {
    const t = await prisma.ticket.findUnique({
      where: { kode },
      select: {
        id: true,
        kode: true,
        judul: true,
        status: true,
        prioritas: true,
        updatedAt: true,
        createdAt: true,
        tenggatAt: true,
        tertundaSejak: true,
        diselesaikanAt: true,
        rating: true,
        ulasan: true,
        deskripsi: true,
        lokasi: true,
        pelaporId: true,
        kategori: {
          select: {
            slug: true,
            label: true,
            icon: true,
            bidangId: true,
            bidang: { select: { label: true, color: true } },
          },
        },
        pelapor: { select: { nama: true, inisial: true } },
        assignee: ASSIGNEE_SELECT,
        attachments: {
          where: { eventId: null },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            namaFile: true,
            mime: true,
            size: true,
            createdAt: true,
            uploadedBy: { select: { nama: true, inisial: true } },
          },
        },
        events: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            tipe: true,
            teks: true,
            createdAt: true,
            user: {
              select: {
                nama: true,
                inisial: true,
                roles: true,
                bidang: { select: { color: true } },
              },
            },
            attachments: {
              orderBy: { createdAt: "asc" },
              select: {
                id: true,
                namaFile: true,
                mime: true,
                size: true,
                createdAt: true,
                uploadedBy: { select: { nama: true, inisial: true } },
              },
            },
          },
        },
      },
    });
    if (!t) return null;
    return {
      id: t.id,
      kode: t.kode,
      judul: t.judul,
      status: t.status as TicketStatus,
      prioritas: t.prioritas as Priority,
      updatedAt: t.updatedAt.toISOString(),
      createdAt: t.createdAt.toISOString(),
      rating: t.rating,
      ulasan: t.ulasan,
      deskripsi: t.deskripsi,
      lokasi: t.lokasi,
      pelaporId: t.pelaporId,
      bidangId: t.kategori.bidangId,
      bidangLabel: t.kategori.bidang.label,
      kategori: {
        slug: t.kategori.slug,
        label: t.kategori.label,
        icon: t.kategori.icon,
        bidangColor: t.kategori.bidang.color,
      },
      assignee: mapAssignee(t.assignee),
      sla: mapSla(t),
      pelapor: { nama: t.pelapor.nama, inisial: t.pelapor.inisial },
      attachments: t.attachments.map((a) => ({
        id: a.id,
        namaFile: a.namaFile,
        mime: a.mime,
        size: a.size,
        createdAt: a.createdAt.toISOString(),
        uploadedBy: a.uploadedBy
          ? { nama: a.uploadedBy.nama, inisial: a.uploadedBy.inisial }
          : null,
      })),
      events: t.events.map((e) => ({
        id: e.id,
        tipe: e.tipe,
        teks: e.teks,
        createdAt: e.createdAt.toISOString(),
        user: e.user
          ? {
              nama: e.user.nama,
              inisial: e.user.inisial,
              role: highestRole(e.user.roles as Role[]),
              bidangColor: e.user.bidang?.color ?? null,
            }
          : null,
        attachments: e.attachments.map((a) => ({
          id: a.id,
          namaFile: a.namaFile,
          mime: a.mime,
          size: a.size,
          createdAt: a.createdAt.toISOString(),
          uploadedBy: a.uploadedBy
            ? { nama: a.uploadedBy.nama, inisial: a.uploadedBy.inisial }
            : null,
        })),
      })),
    };
  }

  async listMine(userId: string, filter?: TicketMineFilter): Promise<TicketRowDTO[]> {
    const q = filter?.search?.trim();
    const rows = await prisma.ticket.findMany({
      where: {
        pelaporId: userId,
        ...(q
          ? {
              OR: [
                { judul: { contains: q, mode: "insensitive" as const } },
                { kode: { contains: q, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      orderBy: { updatedAt: "desc" },
      select: ROW_SELECT,
    });
    return rows.map(mapRow);
  }

  async listInbox(
    bidangId: string | null,
    filter?: TicketInboxFilter,
  ): Promise<PaginatedResult<TicketRowDTO>> {
    const page = Math.max(1, filter?.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filter?.pageSize ?? 20));
    const where = buildInboxWhere(bidangId, filter);

    const [total, rows] = await Promise.all([
      prisma.ticket.count({ where }),
      prisma.ticket.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: ROW_SELECT,
      }),
    ]);

    return {
      items: rows.map(mapRow),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async update(id: string, data: UpdateTicketDTO): Promise<Ticket> {
    const row = await prisma.ticket.update({
      where: { id },
      data: {
        judul: data.judul,
        deskripsi: data.deskripsi,
        prioritas: data.prioritas,
        lokasi: data.lokasi,
      },
    });
    return Ticket.create({
      id: row.id,
      kode: row.kode,
      judul: row.judul,
      deskripsi: row.deskripsi,
      prioritas: row.prioritas as Priority,
      status: row.status as TicketStatus,
      lokasi: row.lokasi,
      rating: row.rating,
      ulasan: row.ulasan,
      views: row.views,
      kategoriId: row.kategoriId,
      pelaporId: row.pelaporId,
      assigneeId: row.assigneeId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async delete(id: string): Promise<void> {
    try {
      await prisma.ticket.delete({ where: { id } });
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") {
        throw new ConflictError("Tiket masih memiliki data terkait dan tidak dapat dihapus.");
      }
      throw e;
    }
  }

  async countMyActive(userId: string): Promise<number> {
    return prisma.ticket.count({ where: { pelaporId: userId, status: { not: "DITUTUP" } } });
  }

  async countInboxOpen(bidangId: string | null): Promise<number> {
    return prisma.ticket.count({ where: { ...bidangScope(bidangId), status: { not: "DITUTUP" } } });
  }

  async inboxStats(bidangId: string | null): Promise<InboxStats> {
    const scope = bidangScope(bidangId);
    const [baru, diproses, tertunda, belumDitugaskan, selesai, ditutup] = await Promise.all([
      prisma.ticket.count({ where: { ...scope, status: "BARU" } }),
      prisma.ticket.count({ where: { ...scope, status: "DIPROSES" } }),
      prisma.ticket.count({ where: { ...scope, status: "TERTUNDA" } }),
      prisma.ticket.count({ where: { ...scope, assigneeId: null, status: { not: "DITUTUP" } } }),
      prisma.ticket.count({ where: { ...scope, status: { in: ["SELESAI", "DITUTUP"] } } }),
      prisma.ticket.count({ where: { ...scope, status: "DITUTUP" } }),
    ]);
    return { baru, diproses, tertunda, belumDitugaskan, selesai, ditutup };
  }

  async analyticsOverview(bidangId: string | null): Promise<AnalyticsOverview> {
    const scope = bidangScope(bidangId);

    // ── 1. Total & selesai % ────────────────────────────────────────────────
    const [total, totalSelesai] = await Promise.all([
      prisma.ticket.count({ where: { ...scope } }),
      prisma.ticket.count({ where: { ...scope, status: { in: ["SELESAI", "DITUTUP"] } } }),
    ]);
    const selesaiPct = total > 0 ? Math.round((totalSelesai / total) * 100) : 0;

    // ── 2. Status distribution ──────────────────────────────────────────────
    const statusGroups = await prisma.ticket.groupBy({
      by: ["status"],
      where: { ...scope },
      _count: { _all: true },
    });
    const STATUS_KEYS: TicketStatus[] = ["BARU", "DIPROSES", "TERTUNDA", "SELESAI", "DITUTUP"];
    const statusMap = new Map(statusGroups.map((g) => [g.status, g._count._all]));
    const status: AnalyticsOverview["status"] = STATUS_KEYS.map((s) => ({
      status: s,
      n: statusMap.get(s) ?? 0,
    }));

    // ── 3. Kepuasan (rating distribution) ──────────────────────────────────
    const [ratingAgg, ratingGroups] = await Promise.all([
      prisma.ticket.aggregate({
        where: { ...scope, rating: { not: null } },
        _avg: { rating: true },
        _count: { rating: true },
      }),
      prisma.ticket.groupBy({
        by: ["rating"],
        where: { ...scope, rating: { not: null } },
        _count: { _all: true },
      }),
    ]);
    const kepuasanAvg =
      ratingAgg._avg.rating != null
        ? Math.round(ratingAgg._avg.rating * 10) / 10
        : 0;
    const jumlahPenilaian = ratingAgg._count.rating;
    const ratingMap = new Map(ratingGroups.map((g) => [g.rating as number, g._count._all]));
    const kepuasan: AnalyticsOverview["kepuasan"] = [5, 4, 3, 2, 1].map((star) => ({
      star,
      n: ratingMap.get(star) ?? 0,
    }));

    // ── 4. Kategori distribution ────────────────────────────────────────────
    const kategoriGroups = await prisma.ticket.groupBy({
      by: ["kategoriId"],
      where: { ...scope },
      _count: { _all: true },
      orderBy: { _count: { kategoriId: "desc" } },
    });
    const kategoriIds = kategoriGroups.map((g) => g.kategoriId);
    const kategoriRows = await prisma.kategori.findMany({
      where: { id: { in: kategoriIds } },
      select: {
        id: true,
        slug: true,
        label: true,
        icon: true,
        bidang: { select: { color: true } },
      },
    });
    const kategoriById = new Map(kategoriRows.map((k) => [k.id, k]));
    const kategori: AnalyticsOverview["kategori"] = kategoriGroups
      .map((g) => {
        const k = kategoriById.get(g.kategoriId);
        if (!k) return null;
        return {
          slug: k.slug,
          label: k.label,
          icon: k.icon,
          bidangColor: k.bidang.color,
          count: g._count._all,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    // ── 5. TUTUP events → avgHari, bulanan.selesai, per-assignee resolution ─
    // Build a Prisma-compatible where for scoping TUTUP events through category
    const eventTicketWhere = bidangId ? { ticket: { kategori: { bidangId } } } : {};
    const tutupEvents = await prisma.ticketEvent.findMany({
      where: { tipe: "TUTUP", ...eventTicketWhere },
      select: {
        createdAt: true,
        ticket: {
          select: { createdAt: true, assigneeId: true, rating: true },
        },
      },
    });

    // avgHari overall (from ticket creation to TUTUP event)
    const avgHari = avgDaysFromSpans(
      tutupEvents.map((ev) => ({ start: ev.ticket.createdAt, end: ev.createdAt })),
    );

    // ── 6. Bulanan: masuk + selesai (last 12 calendar months) ──────────────
    const now = new Date();
    const { months, since: twelveMonthsAgo } = lastNMonths(now, 12);

    // Masuk: tickets created in last 12 months
    const masukTickets = await prisma.ticket.findMany({
      where: { ...scope, createdAt: { gte: twelveMonthsAgo } },
      select: { createdAt: true },
    });
    const masukByMonth = countByMonth(masukTickets.map((t) => t.createdAt));

    // Selesai (TUTUP events): bucket by event createdAt month, within window
    const selesaiByMonth = countByMonth(
      tutupEvents.map((ev) => ev.createdAt).filter((d) => d >= twelveMonthsAgo),
    );

    const bulanan: AnalyticsOverview["bulanan"] = months.map((m) => ({
      bln: m.bln,
      masuk: masukByMonth.get(m.key) ?? 0,
      selesai: selesaiByMonth.get(m.key) ?? 0,
    }));

    // ── 7. Admin performance ────────────────────────────────────────────────
    const assigneeGroups = await prisma.ticket.groupBy({
      by: ["assigneeId"],
      where: { ...scope, assigneeId: { not: null } },
      _count: { _all: true },
      _avg: { rating: true },
    });

    // Per-assignee resolution time from TUTUP events
    const assigneeResolution = new Map<string, { totalMs: number; count: number }>();
    for (const ev of tutupEvents) {
      const aid = ev.ticket.assigneeId;
      if (!aid) continue;
      const prev = assigneeResolution.get(aid) ?? { totalMs: 0, count: 0 };
      assigneeResolution.set(aid, {
        totalMs: prev.totalMs + (ev.createdAt.getTime() - ev.ticket.createdAt.getTime()),
        count: prev.count + 1,
      });
    }

    const assigneeIds = assigneeGroups
      .map((g) => g.assigneeId)
      .filter((id): id is string => id !== null);

    const adminUsers = await prisma.user.findMany({
      where: { id: { in: assigneeIds }, roles: { has: "ADMIN" } },
      select: {
        id: true,
        nama: true,
        inisial: true,
        bidang: { select: { label: true, color: true } },
      },
    });
    const adminGroupMap = new Map(assigneeGroups.map((g) => [g.assigneeId!, g]));

    const admin: AnalyticsOverview["admin"] = adminUsers
      .map((u) => {
        const g = adminGroupMap.get(u.id);
        if (!g) return null;
        const res = assigneeResolution.get(u.id);
        const adminAvgHari = res ? avgDays(res.totalMs, res.count) : 0;
        const adminRating =
          g._avg.rating != null ? Math.round(g._avg.rating * 10) / 10 : 0;
        return {
          nama: u.nama,
          inisial: u.inisial,
          bidangLabel: u.bidang?.label ?? "—",
          bidangColor: u.bidang?.color ?? "215 16% 47%",
          tiket: g._count._all,
          avgHari: adminAvgHari,
          rating: adminRating,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.tiket - a.tiket);

    return {
      ringkasan: { total, selesaiPct, avgHari, kepuasan: kepuasanAvg, jumlahPenilaian },
      bulanan,
      kategori,
      admin,
      status,
      kepuasan,
    };
  }

  async monthlyReport(
    bidangId: string | null,
    range: { start: Date; end: Date },
  ): Promise<MonthlyReport> {
    const { start, end } = range;
    const scope = bidangScope(bidangId);
    const createdInRange = { createdAt: { gte: start, lt: end } };

    // ── 1. masuk = tickets CREATED in range ────────────────────────────────
    const masuk = await prisma.ticket.count({ where: { ...scope, ...createdInRange } });

    // ── 2. Status distribution for tickets CREATED in range (by CURRENT status) ──
    // Note: this is current-status of created-in-range tickets, not a historical snapshot.
    const statusGroups = await prisma.ticket.groupBy({
      by: ["status"],
      where: { ...scope, ...createdInRange },
      _count: { _all: true },
    });
    const STATUS_KEYS: import("@/core/entities/enums").TicketStatus[] = [
      "BARU", "DIPROSES", "TERTUNDA", "SELESAI", "DITUTUP",
    ];
    const statusMap = new Map(statusGroups.map((g) => [g.status, g._count._all]));
    const status: MonthlyReport["status"] = STATUS_KEYS.map((s) => ({
      status: s,
      n: statusMap.get(s) ?? 0,
    }));

    // ── 3. Kategori for tickets CREATED in range ────────────────────────────
    const kategoriGroups = await prisma.ticket.groupBy({
      by: ["kategoriId"],
      where: { ...scope, ...createdInRange },
      _count: { _all: true },
      orderBy: { _count: { kategoriId: "desc" } },
    });
    const kategoriIds = kategoriGroups.map((g) => g.kategoriId);
    const kategoriRows = await prisma.kategori.findMany({
      where: { id: { in: kategoriIds } },
      select: {
        id: true,
        slug: true,
        label: true,
        icon: true,
        bidang: { select: { color: true } },
      },
    });
    const kategoriById = new Map(kategoriRows.map((k) => [k.id, k]));
    const kategori: MonthlyReport["kategori"] = kategoriGroups
      .map((g) => {
        const k = kategoriById.get(g.kategoriId);
        if (!k) return null;
        return {
          slug: k.slug,
          label: k.label,
          icon: k.icon,
          bidangColor: k.bidang.color,
          count: g._count._all,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    // ── 4. TUTUP events IN range → selesai, avgHari, kepuasan, admin perf ──
    // Scope TUTUP events through ticket's category bidang.
    const eventTicketWhere = bidangId ? { ticket: { kategori: { bidangId } } } : {};
    const tutupEvents = await prisma.ticketEvent.findMany({
      where: {
        tipe: "TUTUP",
        createdAt: { gte: start, lt: end },
        ...eventTicketWhere,
      },
      select: {
        createdAt: true,
        ticket: {
          select: { createdAt: true, assigneeId: true, rating: true },
        },
      },
    });

    const selesai = tutupEvents.length;
    // Throughput ratio (can exceed 100% in a catch-up month) — label "Selesai ÷ Masuk".
    const selesaiPct = masuk > 0 ? Math.round((selesai / masuk) * 100) : 0;

    // avgHari: ticket creation → TUTUP event time
    const avgHari = avgDaysFromSpans(
      tutupEvents.map((ev) => ({ start: ev.ticket.createdAt, end: ev.createdAt })),
    );

    // kepuasan: ratings of tickets whose TUTUP is in range
    const ratedTickets = tutupEvents.filter((ev) => ev.ticket.rating != null);
    const jumlahPenilaian = ratedTickets.length;
    const kepuasanAvg =
      jumlahPenilaian > 0
        ? Math.round(
            (ratedTickets.reduce((s, ev) => s + (ev.ticket.rating ?? 0), 0) / jumlahPenilaian) * 10,
          ) / 10
        : 0;

    // rating distribution from tutupEvents cohort
    const ratingCountMap = new Map<number, number>();
    for (const ev of tutupEvents) {
      if (ev.ticket.rating == null) continue;
      ratingCountMap.set(ev.ticket.rating, (ratingCountMap.get(ev.ticket.rating) ?? 0) + 1);
    }
    const kepuasan: MonthlyReport["kepuasan"] = [5, 4, 3, 2, 1].map((star) => ({
      star,
      n: ratingCountMap.get(star) ?? 0,
    }));

    // ── 5. Admin performance: per assignee with TUTUP in range (ADMIN role only) ─
    const assigneeResolution = new Map<string, { totalMs: number; count: number; ratingSum: number; ratingCount: number }>();
    for (const ev of tutupEvents) {
      const aid = ev.ticket.assigneeId;
      if (!aid) continue;
      const prev = assigneeResolution.get(aid) ?? { totalMs: 0, count: 0, ratingSum: 0, ratingCount: 0 };
      assigneeResolution.set(aid, {
        totalMs: prev.totalMs + (ev.createdAt.getTime() - ev.ticket.createdAt.getTime()),
        count: prev.count + 1,
        ratingSum: prev.ratingSum + (ev.ticket.rating ?? 0),
        ratingCount: prev.ratingCount + (ev.ticket.rating != null ? 1 : 0),
      });
    }

    const assigneeIds = [...assigneeResolution.keys()];
    const adminUsers =
      assigneeIds.length > 0
        ? await prisma.user.findMany({
            where: { id: { in: assigneeIds }, roles: { has: "ADMIN" } },
            select: {
              id: true,
              nama: true,
              inisial: true,
              bidang: { select: { label: true, color: true } },
            },
          })
        : [];

    const admin: MonthlyReport["admin"] = adminUsers
      .map((u) => {
        const res = assigneeResolution.get(u.id);
        if (!res) return null;
        const adminAvgHari = avgDays(res.totalMs, res.count);
        const adminRating =
          res.ratingCount > 0 ? Math.round((res.ratingSum / res.ratingCount) * 10) / 10 : 0;
        return {
          nama: u.nama,
          inisial: u.inisial,
          bidangLabel: u.bidang?.label ?? "—",
          bidangColor: u.bidang?.color ?? "215 16% 47%",
          tiket: res.count,
          avgHari: adminAvgHari,
          rating: adminRating,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.tiket - a.tiket);

    return {
      ringkasan: { masuk, selesai, selesaiPct, avgHari, kepuasan: kepuasanAvg, jumlahPenilaian },
      kategori,
      admin,
      status,
      kepuasan,
    };
  }
}

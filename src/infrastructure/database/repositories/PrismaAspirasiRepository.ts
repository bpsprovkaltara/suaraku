import { Prisma } from "@/generated/prisma/client";

import { Aspirasi } from "@/core/entities/Aspirasi";
import type {
  AspirasiAttachmentDTO,
  AspirasiAttachmentRecord,
  AspirasiContext,
  AspirasiDetailDTO,
  AspirasiListFilter,
  AspirasiRowDTO,
  CreateAspirasiAttachmentDTO,
  CreateAspirasiDTO,
  IAspirasiRepository,
  UpdateAspirasiDTO,
} from "@/core/repositories/IAspirasiRepository";
import type { PaginatedResult } from "@/core/repositories/ITicketRepository";
import { prisma } from "@/infrastructure/database/prisma/client";

const PELAPOR_SELECT = { select: { nama: true, inisial: true } } as const;

const ROW_SELECT = {
  id: true,
  kode: true,
  judul: true,
  lokasi: true,
  createdAt: true,
  updatedAt: true,
  pelapor: PELAPOR_SELECT,
  _count: { select: { votes: true, comments: true } },
} as const;

type RawRow = {
  id: string;
  kode: string;
  judul: string;
  lokasi: string | null;
  createdAt: Date;
  updatedAt: Date;
  pelapor: { nama: string; inisial: string | null };
  _count: { votes: number; comments: number };
};

function mapRow(a: RawRow): AspirasiRowDTO {
  return {
    id: a.id,
    kode: a.kode,
    judul: a.judul,
    lokasi: a.lokasi,
    voteCount: a._count.votes,
    commentCount: a._count.comments,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
    pelapor: { nama: a.pelapor.nama, inisial: a.pelapor.inisial },
  };
}

export class PrismaAspirasiRepository implements IAspirasiRepository {
  private async nextKode(year: number): Promise<string> {
    const prefix = `ASP-${year}-`;
    const last = await prisma.aspirasi.findFirst({
      where: { kode: { startsWith: prefix } },
      orderBy: { kode: "desc" },
      select: { kode: true },
    });
    const n = last ? parseInt(last.kode.slice(prefix.length), 10) + 1 : 1;
    return prefix + String(n).padStart(4, "0");
  }

  private toDomain(row: {
    id: string;
    kode: string;
    judul: string;
    deskripsi: string;
    lokasi: string | null;
    views: number;
    pelaporId: string;
    createdAt: Date;
    updatedAt: Date;
  }): Aspirasi {
    return Aspirasi.create({
      id: row.id,
      kode: row.kode,
      judul: row.judul,
      deskripsi: row.deskripsi,
      lokasi: row.lokasi,
      views: row.views,
      pelaporId: row.pelaporId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async create(data: CreateAspirasiDTO): Promise<Aspirasi> {
    const kode = await this.nextKode(new Date().getFullYear());
    const row = await prisma.aspirasi.create({
      data: {
        kode,
        judul: data.judul,
        deskripsi: data.deskripsi,
        lokasi: data.lokasi,
        pelaporId: data.pelaporId,
      },
    });
    return this.toDomain(row);
  }

  private readonly CONTEXT_SELECT = {
    id: true,
    kode: true,
    pelaporId: true,
    createdAt: true,
  } as const;

  async findContextByKode(kode: string): Promise<AspirasiContext | null> {
    const a = await prisma.aspirasi.findUnique({ where: { kode }, select: this.CONTEXT_SELECT });
    return a;
  }

  async findContextById(id: string): Promise<AspirasiContext | null> {
    const a = await prisma.aspirasi.findUnique({ where: { id }, select: this.CONTEXT_SELECT });
    return a;
  }

  async update(id: string, data: UpdateAspirasiDTO): Promise<Aspirasi> {
    const row = await prisma.aspirasi.update({
      where: { id },
      data: { judul: data.judul, deskripsi: data.deskripsi, lokasi: data.lokasi },
    });
    return this.toDomain(row);
  }

  async delete(id: string): Promise<void> {
    await prisma.aspirasi.delete({ where: { id } });
  }

  async addAttachment(
    aspirasiId: string,
    data: CreateAspirasiAttachmentDTO,
  ): Promise<AspirasiAttachmentDTO> {
    const row = await prisma.attachment.create({
      data: {
        aspirasiId,
        namaFile: data.namaFile,
        path: data.path,
        mime: data.mime,
        size: data.size,
        uploadedById: data.uploadedById,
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

  async countAttachments(aspirasiId: string): Promise<number> {
    return prisma.attachment.count({ where: { aspirasiId } });
  }

  async findAttachmentById(id: string): Promise<AspirasiAttachmentRecord | null> {
    const row = await prisma.attachment.findUnique({
      where: { id },
      select: {
        id: true,
        namaFile: true,
        path: true,
        mime: true,
        size: true,
        createdAt: true,
        aspirasiId: true,
        uploadedBy: { select: { nama: true, inisial: true } },
        aspirasi: { select: { kode: true } },
      },
    });
    if (!row || !row.aspirasiId || !row.aspirasi) return null;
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
      aspirasiId: row.aspirasiId,
      aspirasiKode: row.aspirasi.kode,
    };
  }

  async getDetailByKode(kode: string): Promise<AspirasiDetailDTO | null> {
    const a = await prisma.aspirasi.findUnique({
      where: { kode },
      select: {
        id: true,
        kode: true,
        judul: true,
        deskripsi: true,
        lokasi: true,
        pelaporId: true,
        createdAt: true,
        updatedAt: true,
        pelapor: PELAPOR_SELECT,
        _count: { select: { votes: true, comments: true } },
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
    });
    if (!a) return null;
    return {
      id: a.id,
      kode: a.kode,
      judul: a.judul,
      deskripsi: a.deskripsi,
      lokasi: a.lokasi,
      pelaporId: a.pelaporId,
      voteCount: a._count.votes,
      commentCount: a._count.comments,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
      pelapor: { nama: a.pelapor.nama, inisial: a.pelapor.inisial },
      attachments: a.attachments.map((att) => ({
        id: att.id,
        namaFile: att.namaFile,
        mime: att.mime,
        size: att.size,
        createdAt: att.createdAt.toISOString(),
        uploadedBy: att.uploadedBy
          ? { nama: att.uploadedBy.nama, inisial: att.uploadedBy.inisial }
          : null,
      })),
    };
  }

  async list(filter?: AspirasiListFilter): Promise<PaginatedResult<AspirasiRowDTO>> {
    const page = Math.max(1, filter?.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, filter?.pageSize ?? 10));
    const q = filter?.q?.trim();

    const where: Prisma.AspirasiWhereInput = {};
    if (q) {
      where.OR = [
        { judul: { contains: q, mode: "insensitive" as const } },
        { deskripsi: { contains: q, mode: "insensitive" as const } },
      ];
    }
    if (filter?.range) {
      where.createdAt = {
        gte: new Date(Date.now() - Number(filter.range) * 86_400_000),
      };
    }

    const orderBy: Prisma.AspirasiOrderByWithRelationInput[] =
      filter?.sort === "terbaru"
        ? [{ createdAt: "desc" }]
        : [{ votes: { _count: "desc" } }, { createdAt: "desc" }];

    const [total, rows] = await Promise.all([
      prisma.aspirasi.count({ where }),
      prisma.aspirasi.findMany({
        where,
        orderBy,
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
}

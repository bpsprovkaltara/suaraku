import { FeedbackKategori } from "@/core/entities/FeedbackKategori";
import type {
  CreateFeedbackKategoriDTO,
  FeedbackKategoriFilter,
  IFeedbackKategoriRepository,
  UpdateFeedbackKategoriDTO,
} from "@/core/repositories/IFeedbackKategoriRepository";
import type { FeedbackKategori as PrismaFeedbackKategori } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaFeedbackKategoriRepository implements IFeedbackKategoriRepository {
  private toDomain(row: PrismaFeedbackKategori): FeedbackKategori {
    return FeedbackKategori.create({
      id: row.id,
      slug: row.slug,
      label: row.label,
      deskripsi: row.deskripsi,
      icon: row.icon,
      aktif: row.aktif,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async create(data: CreateFeedbackKategoriDTO): Promise<FeedbackKategori> {
    return this.toDomain(
      await prisma.feedbackKategori.create({
        data: {
          slug: data.slug,
          label: data.label,
          deskripsi: data.deskripsi ?? null,
          icon: data.icon ?? null,
          aktif: data.aktif ?? true,
        },
      }),
    );
  }

  async findById(id: string): Promise<FeedbackKategori | null> {
    const row = await prisma.feedbackKategori.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findBySlug(slug: string): Promise<FeedbackKategori | null> {
    const row = await prisma.feedbackKategori.findUnique({ where: { slug } });
    return row ? this.toDomain(row) : null;
  }

  async list(filter?: FeedbackKategoriFilter): Promise<FeedbackKategori[]> {
    const rows = await prisma.feedbackKategori.findMany({
      where: {
        aktif: filter?.aktif,
        OR: filter?.search
          ? [
              { label: { contains: filter.search, mode: "insensitive" } },
              { slug: { contains: filter.search, mode: "insensitive" } },
            ]
          : undefined,
      },
      orderBy: { label: "asc" },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async update(id: string, data: UpdateFeedbackKategoriDTO): Promise<FeedbackKategori> {
    return this.toDomain(
      await prisma.feedbackKategori.update({
        where: { id },
        data: {
          slug: data.slug,
          label: data.label,
          deskripsi: data.deskripsi ?? undefined,
          icon: data.icon ?? undefined,
          aktif: data.aktif,
        },
      }),
    );
  }

  async delete(id: string): Promise<void> {
    await prisma.feedbackKategori.delete({ where: { id } });
  }
}

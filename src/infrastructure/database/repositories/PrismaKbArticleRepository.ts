import { KbArticle } from "@/core/entities/KbArticle";
import type {
  CreateKbArticleDTO,
  IKbArticleRepository,
  KbArticleFilter,
  UpdateKbArticleDTO,
} from "@/core/repositories/IKbArticleRepository";
import type { KbArticle as PrismaKbArticle } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaKbArticleRepository implements IKbArticleRepository {
  private toDomain(row: PrismaKbArticle): KbArticle {
    return KbArticle.create({
      id: row.id,
      pertanyaan: row.pertanyaan,
      jawaban: row.jawaban,
      tag: row.tag,
      populer: row.populer,
      kategoriId: row.kategoriId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async create(data: CreateKbArticleDTO): Promise<KbArticle> {
    return this.toDomain(
      await prisma.kbArticle.create({
        data: {
          pertanyaan: data.pertanyaan,
          jawaban: data.jawaban,
          tag: data.tag ?? null,
          populer: data.populer ?? false,
          kategoriId: data.kategoriId,
        },
      }),
    );
  }

  async findById(id: string): Promise<KbArticle | null> {
    const row = await prisma.kbArticle.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async list(filter?: KbArticleFilter): Promise<KbArticle[]> {
    const rows = await prisma.kbArticle.findMany({
      where: {
        kategoriId: filter?.kategoriId,
        populer: filter?.populer,
        OR: filter?.search
          ? [
              { pertanyaan: { contains: filter.search, mode: "insensitive" } },
              { jawaban: { contains: filter.search, mode: "insensitive" } },
            ]
          : undefined,
      },
      orderBy: [{ populer: "desc" }, { createdAt: "desc" }],
    });
    return rows.map((r) => this.toDomain(r));
  }

  async update(id: string, data: UpdateKbArticleDTO): Promise<KbArticle> {
    return this.toDomain(
      await prisma.kbArticle.update({
        where: { id },
        data: {
          pertanyaan: data.pertanyaan,
          jawaban: data.jawaban,
          tag: data.tag ?? undefined,
          populer: data.populer,
          kategoriId: data.kategoriId,
        },
      }),
    );
  }

  async delete(id: string): Promise<void> {
    await prisma.kbArticle.delete({ where: { id } });
  }
}

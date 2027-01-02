import { AnonFeedback } from "@/core/entities/AnonFeedback";
import type {
  AnonFeedbackRecap,
  CreateAnonFeedbackDTO,
  IAnonFeedbackRepository,
} from "@/core/repositories/IAnonFeedbackRepository";
import type { AnonFeedback as PrismaAnonFeedback } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaAnonFeedbackRepository implements IAnonFeedbackRepository {
  private toDomain(row: PrismaAnonFeedback): AnonFeedback {
    return AnonFeedback.create({
      id: row.id,
      isi: row.isi,
      kategoriBebas: row.kategoriBebas,
      createdAt: row.createdAt,
    });
  }

  async create(data: CreateAnonFeedbackDTO): Promise<AnonFeedback> {
    // Hanya tanggal setempat (WITA) yang disimpan, sebagai tengah malam UTC.
    const now = new Date();
    const dayOnly = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    return this.toDomain(
      await prisma.anonFeedback.create({
        data: {
          isi: data.isi,
          kategoriBebas: data.kategoriBebas ?? null,
          createdAt: dayOnly,
        },
      }),
    );
  }

  async list(): Promise<AnonFeedback[]> {
    const rows = await prisma.anonFeedback.findMany({ orderBy: { createdAt: "desc" } });
    return rows.map((r) => this.toDomain(r));
  }

  async recap(range: { start: Date; end: Date }): Promise<AnonFeedbackRecap> {
    const [grouped, entris] = await Promise.all([
      prisma.anonFeedback.groupBy({
        by: ["kategoriBebas"],
        where: { createdAt: { gte: range.start, lt: range.end } },
        _count: { _all: true },
        orderBy: { _count: { kategoriBebas: "desc" } },
      }),
      prisma.anonFeedback.findMany({
        where: { createdAt: { gte: range.start, lt: range.end } },
        orderBy: { createdAt: "desc" },
        take: 200,
        select: { isi: true, kategoriBebas: true, createdAt: true },
      }),
    ]);

    const masuk = grouped.reduce((sum, g) => sum + g._count._all, 0);
    const perKategori = grouped.map((g) => ({
      kategori: g.kategoriBebas,
      n: g._count._all,
    }));

    return { masuk, perKategori, entri: entris };
  }
}

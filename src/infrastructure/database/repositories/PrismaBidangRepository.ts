import { Bidang } from "@/core/entities/Bidang";
import type {
  BidangFilter,
  CreateBidangDTO,
  IBidangRepository,
  UpdateBidangDTO,
} from "@/core/repositories/IBidangRepository";
import type { Bidang as PrismaBidang } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaBidangRepository implements IBidangRepository {
  private toDomain(row: PrismaBidang): Bidang {
    return Bidang.create({
      id: row.id,
      slug: row.slug,
      label: row.label,
      namaLengkap: row.namaLengkap,
      color: row.color,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async create(data: CreateBidangDTO): Promise<Bidang> {
    return this.toDomain(await prisma.bidang.create({ data }));
  }

  async findById(id: string): Promise<Bidang | null> {
    const row = await prisma.bidang.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findBySlug(slug: string): Promise<Bidang | null> {
    const row = await prisma.bidang.findUnique({ where: { slug } });
    return row ? this.toDomain(row) : null;
  }

  async list(filter?: BidangFilter): Promise<Bidang[]> {
    const rows = await prisma.bidang.findMany({
      where: filter?.search
        ? {
            OR: [
              { label: { contains: filter.search, mode: "insensitive" } },
              { namaLengkap: { contains: filter.search, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { label: "asc" },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async update(id: string, data: UpdateBidangDTO): Promise<Bidang> {
    return this.toDomain(await prisma.bidang.update({ where: { id }, data }));
  }

  async delete(id: string): Promise<void> {
    await prisma.bidang.delete({ where: { id } });
  }
}

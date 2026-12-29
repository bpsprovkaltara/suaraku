import { Kategori } from "@/core/entities/Kategori";
import type {
  CreateKategoriDTO,
  IKategoriRepository,
  KategoriFilter,
  KategoriFilterOptionDTO,
  KategoriOptionDTO,
  UpdateKategoriDTO,
} from "@/core/repositories/IKategoriRepository";
import type { Kategori as PrismaKategori } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaKategoriRepository implements IKategoriRepository {
  private toDomain(row: PrismaKategori): Kategori {
    return Kategori.create({
      id: row.id,
      slug: row.slug,
      label: row.label,
      deskripsi: row.deskripsi,
      icon: row.icon,
      aktif: row.aktif,
      slaJam: row.slaJam,
      bidangId: row.bidangId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async create(data: CreateKategoriDTO): Promise<Kategori> {
    return this.toDomain(
      await prisma.kategori.create({
        data: {
          slug: data.slug,
          label: data.label,
          deskripsi: data.deskripsi ?? null,
          icon: data.icon ?? null,
          aktif: data.aktif ?? true,
          slaJam: data.slaJam ?? null,
          bidangId: data.bidangId,
        },
      }),
    );
  }

  async findById(id: string): Promise<Kategori | null> {
    const row = await prisma.kategori.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findBySlug(slug: string): Promise<Kategori | null> {
    const row = await prisma.kategori.findUnique({ where: { slug } });
    return row ? this.toDomain(row) : null;
  }

  async list(filter?: KategoriFilter): Promise<Kategori[]> {
    const rows = await prisma.kategori.findMany({
      where: {
        bidangId: filter?.bidangId,
        aktif: filter?.aktif,
        label: filter?.search ? { contains: filter.search, mode: "insensitive" } : undefined,
      },
      orderBy: { label: "asc" },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async update(id: string, data: UpdateKategoriDTO): Promise<Kategori> {
    return this.toDomain(
      await prisma.kategori.update({
        where: { id },
        data: {
          slug: data.slug,
          label: data.label,
          deskripsi: data.deskripsi ?? undefined,
          icon: data.icon ?? undefined,
          aktif: data.aktif,
          // undefined = tidak diubah; null = hapus SLA.
          slaJam: data.slaJam,
          bidangId: data.bidangId,
        },
      }),
    );
  }

  async delete(id: string): Promise<void> {
    await prisma.kategori.delete({ where: { id } });
  }

  async listOptions(): Promise<KategoriOptionDTO[]> {
    const rows = await prisma.kategori.findMany({
      where: { aktif: true },
      orderBy: { label: "asc" },
      select: {
        slug: true,
        label: true,
        deskripsi: true,
        icon: true,
        bidang: { select: { label: true, color: true } },
      },
    });
    return rows.map((k) => ({
      slug: k.slug,
      label: k.label,
      deskripsi: k.deskripsi,
      icon: k.icon,
      bidangLabel: k.bidang.label,
      bidangColor: k.bidang.color,
    }));
  }

  async listFilterOptions(bidangId: string | null): Promise<KategoriFilterOptionDTO[]> {
    return prisma.kategori.findMany({
      where: bidangId ? { bidangId } : undefined,
      orderBy: { label: "asc" },
      select: { slug: true, label: true },
    });
  }
}

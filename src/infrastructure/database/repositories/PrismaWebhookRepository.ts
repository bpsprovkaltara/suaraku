import type { NotifEvent } from "@/core/entities/enums";
import { Webhook } from "@/core/entities/Webhook";
import type {
  CreateWebhookDTO,
  IWebhookRepository,
  UpdateWebhookDTO,
} from "@/core/repositories/IWebhookRepository";
import type { Webhook as PrismaWebhook } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaWebhookRepository implements IWebhookRepository {
  private toDomain(row: PrismaWebhook): Webhook {
    return Webhook.create({
      id: row.id,
      nama: row.nama,
      url: row.url,
      events: row.events as NotifEvent[],
      aktif: row.aktif,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async create(data: CreateWebhookDTO): Promise<Webhook> {
    return this.toDomain(
      await prisma.webhook.create({
        data: {
          nama: data.nama,
          url: data.url,
          events: data.events,
          aktif: data.aktif ?? true,
        },
      }),
    );
  }

  async findById(id: string): Promise<Webhook | null> {
    const row = await prisma.webhook.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async list(): Promise<Webhook[]> {
    const rows = await prisma.webhook.findMany({ orderBy: { createdAt: "desc" } });
    return rows.map((r) => this.toDomain(r));
  }

  async update(id: string, data: UpdateWebhookDTO): Promise<Webhook> {
    return this.toDomain(
      await prisma.webhook.update({
        where: { id },
        data: {
          nama: data.nama,
          url: data.url,
          events: data.events,
          aktif: data.aktif,
        },
      }),
    );
  }

  async delete(id: string): Promise<void> {
    await prisma.webhook.delete({ where: { id } });
  }
}

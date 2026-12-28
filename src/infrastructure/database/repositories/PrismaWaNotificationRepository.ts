import type { WaStatus } from "@/core/entities/enums";
import { WaNotification } from "@/core/entities/WaNotification";
import type {
  CreateWaNotificationDTO,
  IWaNotificationRepository,
  WaDeliveryUpdate,
  WaNotificationFilter,
  WaNotificationListItem,
  WaStatusCounts,
} from "@/core/repositories/IWaNotificationRepository";
import type { WaNotification as PrismaWaNotification } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaWaNotificationRepository implements IWaNotificationRepository {
  private toDomain(row: PrismaWaNotification): WaNotification {
    return WaNotification.create({
      id: row.id,
      reminderId: row.reminderId,
      phone: row.phone,
      menaraPegawaiId: row.menaraPegawaiId,
      topic: row.topic,
      message: row.message,
      status: row.status as WaStatus,
      idempotencyKey: row.idempotencyKey,
      lastError: row.lastError,
      sentAt: row.sentAt,
      ticketId: row.ticketId,
      recipientUserId: row.recipientUserId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async create(data: CreateWaNotificationDTO): Promise<WaNotification> {
    return this.toDomain(
      await prisma.waNotification.create({
        data: {
          phone: data.phone,
          menaraPegawaiId: data.menaraPegawaiId,
          topic: data.topic,
          message: data.message,
          idempotencyKey: data.idempotencyKey,
          ticketId: data.ticketId ?? null,
          recipientUserId: data.recipientUserId ?? null,
        },
      }),
    );
  }

  async findByIdempotencyKey(key: string): Promise<WaNotification | null> {
    const row = await prisma.waNotification.findUnique({ where: { idempotencyKey: key } });
    return row ? this.toDomain(row) : null;
  }

  async findById(id: string): Promise<WaNotification | null> {
    const row = await prisma.waNotification.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async resetForRetry(id: string, idempotencyKey: string): Promise<WaNotification> {
    return this.toDomain(
      await prisma.waNotification.update({
        where: { id },
        data: {
          idempotencyKey,
          reminderId: null,
          status: "QUEUED",
          lastError: null,
          sentAt: null,
        },
      }),
    );
  }

  async setReminderId(id: string, reminderId: string, status: WaStatus): Promise<void> {
    await prisma.waNotification.update({
      where: { id },
      data: { reminderId, status },
    });
  }

  async markFailed(id: string, error: string): Promise<void> {
    await prisma.waNotification.update({
      where: { id },
      data: { status: "FAILED", lastError: error },
    });
  }

  async updateStatusByReminderId(reminderId: string, update: WaDeliveryUpdate): Promise<void> {
    await prisma.waNotification.updateMany({
      where: { reminderId },
      data: {
        status: update.status,
        sentAt: update.sentAt ?? undefined,
        lastError: update.error ?? undefined,
      },
    });
  }

  async list(filter?: WaNotificationFilter): Promise<WaNotificationListItem[]> {
    const search = filter?.search?.trim();
    const rows = await prisma.waNotification.findMany({
      where: {
        status: filter?.status,
        ...(search
          ? {
              OR: [
                { phone: { contains: search, mode: "insensitive" } },
                { recipientUser: { is: { nama: { contains: search, mode: "insensitive" } } } },
                { ticket: { is: { kode: { contains: search, mode: "insensitive" } } } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: filter?.take ?? 100,
      select: {
        id: true,
        phone: true,
        menaraPegawaiId: true,
        status: true,
        lastError: true,
        sentAt: true,
        createdAt: true,
        ticket: { select: { kode: true } },
        recipientUser: { select: { nama: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      phone: r.phone,
      viaMenara: !!r.menaraPegawaiId,
      status: r.status as WaStatus,
      ticketKode: r.ticket?.kode ?? null,
      recipientNama: r.recipientUser?.nama ?? null,
      lastError: r.lastError,
      sentAt: r.sentAt,
      createdAt: r.createdAt,
    }));
  }

  async statusCounts(): Promise<WaStatusCounts> {
    const grouped = await prisma.waNotification.groupBy({
      by: ["status"],
      _count: { _all: true },
    });
    const counts: WaStatusCounts = { total: 0, QUEUED: 0, SENT: 0, FAILED: 0, EXPIRED: 0 };
    for (const g of grouped) {
      const n = g._count._all;
      counts[g.status as WaStatus] += n;
      counts.total += n;
    }
    return counts;
  }
}

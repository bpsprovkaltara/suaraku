import { Notification } from "@/core/entities/Notification";
import type {
  CreateNotificationDTO,
  INotificationRepository,
  NotificationFilter,
  NotificationListItem,
} from "@/core/repositories/INotificationRepository";
import type { Notification as PrismaNotification } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaNotificationRepository implements INotificationRepository {
  private toDomain(row: PrismaNotification): Notification {
    return Notification.create({
      id: row.id,
      judul: row.judul,
      teks: row.teks,
      dibaca: row.dibaca,
      userId: row.userId,
      ticketId: row.ticketId,
      createdAt: row.createdAt,
    });
  }

  async create(data: CreateNotificationDTO): Promise<Notification> {
    return this.toDomain(
      await prisma.notification.create({
        data: {
          judul: data.judul,
          teks: data.teks,
          userId: data.userId,
          ticketId: data.ticketId ?? null,
        },
      }),
    );
  }

  async findById(id: string): Promise<Notification | null> {
    const row = await prisma.notification.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async listByUser(userId: string, filter?: NotificationFilter): Promise<NotificationListItem[]> {
    const rows = await prisma.notification.findMany({
      where: { userId, dibaca: filter?.unreadOnly ? false : undefined },
      orderBy: { createdAt: "desc" },
      take: filter?.limit ?? 50,
      include: { ticket: { select: { kode: true } } },
    });
    return rows.map((r) => ({
      notification: this.toDomain(r),
      ticketKode: r.ticket?.kode ?? null,
    }));
  }

  async countUnread(userId: string): Promise<number> {
    return prisma.notification.count({ where: { userId, dibaca: false } });
  }

  async markRead(id: string): Promise<Notification> {
    return this.toDomain(
      await prisma.notification.update({ where: { id }, data: { dibaca: true } }),
    );
  }

  async markAllRead(userId: string): Promise<number> {
    const { count } = await prisma.notification.updateMany({
      where: { userId, dibaca: false },
      data: { dibaca: true },
    });
    return count;
  }
}

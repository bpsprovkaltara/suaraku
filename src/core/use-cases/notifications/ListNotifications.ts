import type { Notification } from "@/core/entities/Notification";
import type { DomainError } from "@/core/errors";
import type {
  INotificationRepository,
  NotificationFilter,
} from "@/core/repositories/INotificationRepository";
import { ok, type Result } from "@/shared-kernel/result";

export type NotificationListResult = {
  items: Array<ReturnType<Notification["toJSON"]> & { ticketKode: string | null }>;
  unreadCount: number;
};

export class ListNotifications {
  constructor(private readonly repo: INotificationRepository) {}

  async execute(
    userId: string,
    filter?: NotificationFilter,
  ): Promise<Result<NotificationListResult, DomainError>> {
    const [rows, unreadCount] = await Promise.all([
      this.repo.listByUser(userId, filter),
      this.repo.countUnread(userId),
    ]);
    return ok({
      items: rows.map((row) => ({ ...row.notification.toJSON(), ticketKode: row.ticketKode })),
      unreadCount,
    });
  }
}

import type { Notification } from "@/core/entities/Notification";
import type { DomainError } from "@/core/errors";
import type {
  INotificationRepository,
  NotificationFilter,
} from "@/core/repositories/INotificationRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListNotifications {
  constructor(private readonly repo: INotificationRepository) {}

  async execute(
    userId: string,
    filter?: NotificationFilter,
  ): Promise<Result<Notification[], DomainError>> {
    return ok(await this.repo.listByUser(userId, filter));
  }
}

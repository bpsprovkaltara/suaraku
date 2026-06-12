import type { DomainError } from "@/core/errors";
import type { INotificationRepository } from "@/core/repositories/INotificationRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class MarkAllNotificationsRead {
  constructor(private readonly repo: INotificationRepository) {}

  async execute(userId: string): Promise<Result<{ updated: number }, DomainError>> {
    const updated = await this.repo.markAllRead(userId);
    return ok({ updated });
  }
}

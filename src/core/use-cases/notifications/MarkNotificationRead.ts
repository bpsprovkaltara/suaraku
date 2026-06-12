import type { Notification } from "@/core/entities/Notification";
import { AuthorizationError, NotFoundError, type DomainError } from "@/core/errors";
import type { INotificationRepository } from "@/core/repositories/INotificationRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class MarkNotificationRead {
  constructor(private readonly repo: INotificationRepository) {}

  async execute(userId: string, id: string): Promise<Result<Notification, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Notifikasi tidak ditemukan."));
    if (current.userId !== userId)
      return err(new AuthorizationError("Bukan notifikasi Anda."));
    return ok(await this.repo.markRead(id));
  }
}

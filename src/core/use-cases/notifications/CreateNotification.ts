import type { Notification } from "@/core/entities/Notification";
import type { DomainError } from "@/core/errors";
import type {
  CreateNotificationDTO,
  INotificationRepository,
} from "@/core/repositories/INotificationRepository";
import { ok, type Result } from "@/shared-kernel/result";

// Internal use case — invoked by event handlers (e.g. status change), not a
// public endpoint.
export class CreateNotification {
  constructor(private readonly repo: INotificationRepository) {}

  async execute(data: CreateNotificationDTO): Promise<Result<Notification, DomainError>> {
    return ok(await this.repo.create(data));
  }
}

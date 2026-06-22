import type { DomainError } from "@/core/errors";
import type {
  IWaNotificationRepository,
  WaNotificationFilter,
  WaNotificationListItem,
  WaStatusCounts,
} from "@/core/repositories/IWaNotificationRepository";
import { ok, type Result } from "@/shared-kernel/result";

export type WaDashboard = {
  items: WaNotificationListItem[];
  counts: WaStatusCounts; // selalu global (tak terpengaruh filter)
};

// Dashboard pemantauan kiriman WhatsApp untuk SUPERADMIN.
export class ListWaNotifications {
  constructor(private readonly repo: IWaNotificationRepository) {}

  async execute(filter?: WaNotificationFilter): Promise<Result<WaDashboard, DomainError>> {
    const [items, counts] = await Promise.all([
      this.repo.list(filter),
      this.repo.statusCounts(),
    ]);
    return ok({ items, counts });
  }
}

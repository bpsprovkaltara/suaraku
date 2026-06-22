import type { WaStatus } from "@/core/entities/enums";
import type { DomainError } from "@/core/errors";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import { ok, type Result } from "@/shared-kernel/result";

export type RecordWaDeliveryInput = {
  reminderId: string;
  status: WaStatus;
  sentAt?: Date | null;
  error?: string | null;
};

// Terapkan status terminal dari callback worker new-reminder ke baris audit.
// Idempotent: callback yang sama bisa datang lebih dari sekali.
export class RecordWaDeliveryStatus {
  constructor(private readonly waRepo: IWaNotificationRepository) {}

  async execute(input: RecordWaDeliveryInput): Promise<Result<void, DomainError>> {
    await this.waRepo.updateStatusByReminderId(input.reminderId, {
      status: input.status,
      sentAt: input.sentAt ?? null,
      error: input.error ?? null,
    });
    return ok(undefined);
  }
}

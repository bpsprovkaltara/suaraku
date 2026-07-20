import {
  ConflictError,
  NotFoundError,
  type DomainError,
} from "@/core/errors";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import type { INotifier } from "@/core/services/INotifier";
import type { WaStatus } from "@/core/entities/enums";
import { err, ok, type Result } from "@/shared-kernel/result";

export type RetryWaResult = {
  id: string;
  status: WaStatus;
  reminderId: string | null;
};

/** Re-enqueue a FAILED or EXPIRED WhatsApp notification via the reminder service. */
export class RetryWaNotification {
  constructor(
    private readonly repo: IWaNotificationRepository,
    private readonly notifier: INotifier,
    private readonly appPublicUrl: string,
  ) {}

  async execute(id: string): Promise<Result<RetryWaResult, DomainError>> {
    const existing = await this.repo.findById(id);
    if (!existing) return err(new NotFoundError("Notifikasi tidak ditemukan."));

    const status = existing.status;
    if (status !== "FAILED" && status !== "EXPIRED") {
      return err(
        new ConflictError("Hanya notifikasi gagal atau kedaluwarsa yang dapat dikirim ulang."),
      );
    }

    const props = existing.toJSON();
    const idempotencyKey = `${props.idempotencyKey}:retry:${Date.now()}`;
    const reset = await this.repo.resetForRetry(id, idempotencyKey);

    try {
      const callbackUrl = this.appPublicUrl
        ? `${this.appPublicUrl.replace(/\/+$/, "")}/api/webhooks/new-reminder`
        : undefined;
      const sent = await this.notifier.send({
        phone: props.phone,
        message: props.message,
        idempotencyKey,
        callbackUrl,
      });
      const nextStatus = (sent.status.toUpperCase() as WaStatus) || "QUEUED";
      await this.repo.setReminderId(reset.id, sent.id, nextStatus);
      return ok({ id: reset.id, status: nextStatus, reminderId: sent.id });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Gagal mengirim ulang.";
      await this.repo.markFailed(reset.id, msg);
      return err(new ConflictError(msg));
    }
  }
}

import {
  ConflictError,
  NotFoundError,
  type DomainError,
} from "@/core/errors";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import type { INotifier, NotificationRecipient } from "@/core/ports/INotifier";
import type { WaStatus } from "@/core/entities/enums";
import {
  coerceWaStatus,
  PESAN_DISEMBUNYIKAN,
  WA_TOPIC,
  waCallbackUrl,
} from "@/core/services/notifications/wa-delivery";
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
    if (props.message === PESAN_DISEMBUNYIKAN) {
      return err(
        new ConflictError("Pesan sensitif tidak disimpan sehingga tidak bisa dikirim ulang. Ulangi prosesnya dari awal."),
      );
    }
    // Alamat yang sama dengan pengiriman pertama. Baris lama hanya punya nomor.
    const recipient: NotificationRecipient = props.menaraPegawaiId
      ? { menaraPegawaiId: props.menaraPegawaiId }
      : { phone: props.phone ?? "" };
    const idempotencyKey = `${props.idempotencyKey}:retry:${Date.now()}`;
    const reset = await this.repo.resetForRetry(id, idempotencyKey);

    try {
      const sent = await this.notifier.send({
        recipient,
        message: props.message,
        topic: props.topic ?? WA_TOPIC.TIKET,
        // Dikirim ulang atas permintaan superadmin: jangan tunggu gelombang.
        priority: "urgent",
        idempotencyKey,
        callbackUrl: waCallbackUrl(this.appPublicUrl),
      });
      const nextStatus = coerceWaStatus(sent.status);
      await this.repo.setReminderId(reset.id, sent.id, nextStatus);
      return ok({ id: reset.id, status: nextStatus, reminderId: sent.id });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Gagal mengirim ulang.";
      await this.repo.markFailed(reset.id, msg);
      return err(new ConflictError(msg));
    }
  }
}

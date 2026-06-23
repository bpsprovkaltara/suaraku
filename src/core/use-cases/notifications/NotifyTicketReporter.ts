import { WaStatus } from "@/core/entities/enums";
import type { DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import type { INotifier } from "@/core/services/INotifier";
import { ok, type Result } from "@/shared-kernel/result";

export type ReporterEvent = "ASSIGNED" | "DIPROSES" | "SELESAI";

export type NotifyReporterInput = {
  ticketId: string;
  event: ReporterEvent;
  judul: string;
  assigneeName?: string;
  assigneeId?: string;
};

export type NotifyReporterResult = {
  sent: boolean; // true bila WA berhasil di-enqueue
  skipped: "no-ticket" | "no-phone" | "duplicate" | null;
};

// Best-effort: kirim notifikasi WA ke pelapor saat tiketnya ditugaskan,
// diproses, atau diselesaikan. Tidak pernah throw karena masalah pengiriman —
// kegagalan tercatat di tabel WaNotification.
export class NotifyTicketReporter {
  constructor(
    private readonly ticketRepo: ITicketRepository,
    private readonly userRepo: IUserRepository,
    private readonly bidangRepo: IBidangRepository,
    private readonly waRepo: IWaNotificationRepository,
    private readonly notifier: INotifier,
    private readonly appPublicUrl: string,
  ) {}

  async execute(input: NotifyReporterInput): Promise<Result<NotifyReporterResult, DomainError>> {
    const ctx = await this.ticketRepo.findContextById(input.ticketId);
    if (!ctx) return ok({ sent: false, skipped: "no-ticket" });

    const pelapor = await this.userRepo.findById(ctx.pelaporId);
    const phone = pelapor?.nomorWa?.trim();
    if (!phone) return ok({ sent: false, skipped: "no-phone" });

    // ASSIGNED dikunci per penerima agar re-delegasi ke orang lain tetap memicu
    // ulang; transisi status dikunci sekali per status.
    const suffix = input.event === "ASSIGNED" ? `ASSIGNED:${input.assigneeId ?? "?"}` : input.event;
    const idempotencyKey = `suaraku:tiket:${input.ticketId}:pelapor:${suffix}`;
    if (await this.waRepo.findByIdempotencyKey(idempotencyKey))
      return ok({ sent: false, skipped: "duplicate" });

    const bidang = await this.bidangRepo.findById(ctx.bidangId);
    const message = this.buildMessage(input, ctx.kode, bidang?.label ?? "-");
    const callbackUrl = `${this.appPublicUrl}/api/webhooks/new-reminder`;

    const record = await this.waRepo.create({
      phone,
      message,
      idempotencyKey,
      ticketId: input.ticketId,
      recipientUserId: ctx.pelaporId,
    });

    try {
      const res = await this.notifier.send({ phone, message, idempotencyKey, callbackUrl });
      await this.waRepo.setReminderId(record.id, res.id, coerceStatus(res.status));
      return ok({ sent: true, skipped: null });
    } catch (e) {
      await this.waRepo.markFailed(record.id, e instanceof Error ? e.message : String(e));
      return ok({ sent: false, skipped: null });
    }
  }

  private buildMessage(input: NotifyReporterInput, kode: string, bidangLabel: string): string {
    const url = `${this.appPublicUrl}/tiket/${kode}`;
    switch (input.event) {
      case "ASSIGNED":
        return [
          `✅ Tiket *${kode}* Anda telah ditugaskan`,
          `"${input.judul}"`,
          `Penanggung jawab: ${input.assigneeName ?? "-"} (tim ${bidangLabel})`,
          "",
          "Pantau perkembangan di:",
          url,
        ].join("\n");
      case "DIPROSES":
        return [
          `🔧 Tiket *${kode}* sedang diproses`,
          `"${input.judul}"`,
          `Tim ${bidangLabel} sedang menangani laporan Anda.`,
          "",
          "Lihat detail / balas di:",
          url,
        ].join("\n");
      case "SELESAI":
        return [
          `🎉 Tiket *${kode}* telah diselesaikan`,
          `"${input.judul}"`,
          "Mohon konfirmasi & beri penilaian agar tiket dapat ditutup:",
          url,
        ].join("\n");
    }
  }
}

function coerceStatus(value: string): WaStatus {
  return (Object.values(WaStatus) as string[]).includes(value)
    ? (value as WaStatus)
    : WaStatus.QUEUED;
}

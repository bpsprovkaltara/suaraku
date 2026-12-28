import type { DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import type { INotifier } from "@/core/ports/INotifier";
import {
  deliverWa,
  WA_TOPIC,
  waCallbackUrl,
  waTargetFor,
} from "@/core/services/notifications/wa-delivery";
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
    const to = pelapor ? waTargetFor(pelapor) : null;
    if (!to) return ok({ sent: false, skipped: "no-phone" });

    // ASSIGNED dikunci per penerima agar re-delegasi ke orang lain tetap memicu
    // ulang; transisi status dikunci sekali per status.
    const suffix = input.event === "ASSIGNED" ? `ASSIGNED:${input.assigneeId ?? "?"}` : input.event;
    const idempotencyKey = `suaraku:tiket:${input.ticketId}:pelapor:${suffix}`;
    if (await this.waRepo.findByIdempotencyKey(idempotencyKey))
      return ok({ sent: false, skipped: "duplicate" });

    const bidang = await this.bidangRepo.findById(ctx.bidangId);
    const message = this.buildMessage(input, ctx.kode, bidang?.label ?? "-");
    const sent = await deliverWa(
      { waRepo: this.waRepo, notifier: this.notifier },
      {
        to,
        message,
        topic: WA_TOPIC.TIKET,
        priority: "urgent",
        idempotencyKey,
        callbackUrl: waCallbackUrl(this.appPublicUrl),
        ticketId: input.ticketId,
      },
    );
    return ok({ sent, skipped: null });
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

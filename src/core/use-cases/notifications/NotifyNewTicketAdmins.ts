import type { Priority } from "@/core/entities/enums";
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

export type NotifyNewTicketInput = {
  ticketId: string;
  judul: string;
  prioritas: Priority;
};

// Ringkasan hasil — dikembalikan agar lapisan delivery dapat mencatat log.
export type NotifySummary = {
  recipients: number; // penanggung jawab yang bisa dihubungi lewat WA
  queued: number; // berhasil di-enqueue ke layanan pengirim
  failed: number; // gagal enqueue (sudah dicatat di baris WaNotification)
};

// Best-effort: kirim notifikasi WA ke setiap penanggung jawab aktif yang bisa
// dihubungi (tertaut Menara atau punya nomor lokal) dari bidang pemilik tiket — yaitu ADMIN dan PEGAWAI yang di-scope ke bidang
// tersebut. Tidak pernah throw karena masalah pengiriman — kegagalan tercatat
// di tabel WaNotification dan terangkum di NotifySummary.
export class NotifyNewTicketAdmins {
  constructor(
    private readonly ticketRepo: ITicketRepository,
    private readonly userRepo: IUserRepository,
    private readonly bidangRepo: IBidangRepository,
    private readonly waRepo: IWaNotificationRepository,
    private readonly notifier: INotifier,
    private readonly appPublicUrl: string,
  ) {}

  async execute(input: NotifyNewTicketInput): Promise<Result<NotifySummary, DomainError>> {
    const ctx = await this.ticketRepo.findContextById(input.ticketId);
    if (!ctx) return ok({ recipients: 0, queued: 0, failed: 0 });

    const bidang = await this.bidangRepo.findById(ctx.bidangId);
    // Penanggung jawab bidang = siapa pun yang di-scope ke bidang ini (ADMIN +
    // PEGAWAI bidang). SUPERADMIN/PIMPINAN/pelapor punya bidangId null → terkecuali.
    const targets = (await this.userRepo.list({ bidangId: ctx.bidangId, aktif: true }))
      .map((a) => waTargetFor(a))
      .filter((t) => t !== null);

    if (targets.length === 0) return ok({ recipients: 0, queued: 0, failed: 0 });

    const message = this.buildMessage({
      kode: ctx.kode,
      judul: input.judul,
      prioritas: input.prioritas,
      bidangLabel: bidang?.label ?? "-",
    });
    const callbackUrl = waCallbackUrl(this.appPublicUrl);

    let queued = 0;
    let failed = 0;
    for (const to of targets) {
      const idempotencyKey = `suaraku:tiket:${input.ticketId}:${to.userId}`;
      // Idempoten: lewati bila percobaan untuk penerima ini sudah pernah dibuat.
      if (await this.waRepo.findByIdempotencyKey(idempotencyKey)) continue;

      // Banyak penerima sekaligus: biarkan new-reminder mengatur jeda kirim.
      const sent = await deliverWa(
        { waRepo: this.waRepo, notifier: this.notifier },
        {
          to,
          message,
          topic: WA_TOPIC.TIKET,
          priority: "normal",
          idempotencyKey,
          callbackUrl,
          ticketId: input.ticketId,
        },
      );
      if (sent) queued += 1;
      else failed += 1;
    }

    return ok({ recipients: targets.length, queued, failed });
  }

  private buildMessage(args: {
    kode: string;
    judul: string;
    prioritas: Priority;
    bidangLabel: string;
  }): string {
    return [
      `🎫 *Tiket Baru* — ${args.kode}`,
      args.judul,
      `Bidang: ${args.bidangLabel} · Prioritas: ${args.prioritas}`,
      "",
      "Mohon tinjau & tindak lanjuti di sistem:",
      `${this.appPublicUrl}/tiket/${args.kode}`,
    ].join("\n");
  }
}

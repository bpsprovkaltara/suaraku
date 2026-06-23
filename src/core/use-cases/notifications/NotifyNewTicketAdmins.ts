import { WaStatus, type Priority } from "@/core/entities/enums";
import type { DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import type { INotifier } from "@/core/services/INotifier";
import { ok, type Result } from "@/shared-kernel/result";

export type NotifyNewTicketInput = {
  ticketId: string;
  judul: string;
  prioritas: Priority;
};

// Ringkasan hasil — dikembalikan agar lapisan delivery dapat mencatat log.
export type NotifySummary = {
  recipients: number; // penanggung jawab bernomor yang ditargetkan
  queued: number; // berhasil di-enqueue ke layanan pengirim
  failed: number; // gagal enqueue (sudah dicatat di baris WaNotification)
};

// Best-effort: kirim notifikasi WA ke setiap penanggung jawab aktif (bernomor)
// dari bidang pemilik tiket — yaitu ADMIN dan PEGAWAI yang di-scope ke bidang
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
    const admins = (await this.userRepo.list({ bidangId: ctx.bidangId, aktif: true }))
      .filter((a) => !!a.nomorWa && a.nomorWa.trim().length > 0);

    if (admins.length === 0) return ok({ recipients: 0, queued: 0, failed: 0 });

    const message = this.buildMessage({
      kode: ctx.kode,
      judul: input.judul,
      prioritas: input.prioritas,
      bidangLabel: bidang?.label ?? "-",
    });
    const callbackUrl = `${this.appPublicUrl}/api/webhooks/new-reminder`;

    let queued = 0;
    let failed = 0;
    for (const admin of admins) {
      const idempotencyKey = `suaraku:tiket:${input.ticketId}:${admin.id}`;
      // Idempoten: lewati bila percobaan untuk admin ini sudah pernah dibuat.
      const existing = await this.waRepo.findByIdempotencyKey(idempotencyKey);
      if (existing) continue;

      const record = await this.waRepo.create({
        phone: admin.nomorWa!,
        message,
        idempotencyKey,
        ticketId: input.ticketId,
        recipientUserId: admin.id,
      });

      try {
        const res = await this.notifier.send({
          phone: admin.nomorWa!,
          message,
          idempotencyKey,
          callbackUrl,
        });
        await this.waRepo.setReminderId(record.id, res.id, coerceStatus(res.status));
        queued += 1;
      } catch (e) {
        await this.waRepo.markFailed(record.id, e instanceof Error ? e.message : String(e));
        failed += 1;
      }
    }

    return ok({ recipients: admins.length, queued, failed });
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

function coerceStatus(value: string): WaStatus {
  return (Object.values(WaStatus) as string[]).includes(value)
    ? (value as WaStatus)
    : WaStatus.QUEUED;
}

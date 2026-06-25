import type { Priority } from "@/core/entities/enums";
import type { DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { INotificationRepository } from "@/core/repositories/INotificationRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import { ok, type Result } from "@/shared-kernel/result";

export type NotifyNewTicketInternalInput = {
  ticketId: string;
  judul: string;
  prioritas: Priority;
};

export type NotifyNewTicketInternalSummary = {
  recipients: number;
  created: number;
};

// Best-effort: buat notifikasi in-app untuk penanggung jawab bidang pemilik tiket.
export class NotifyNewTicketInternal {
  constructor(
    private readonly ticketRepo: ITicketRepository,
    private readonly userRepo: IUserRepository,
    private readonly bidangRepo: IBidangRepository,
    private readonly notifRepo: INotificationRepository,
  ) {}

  async execute(
    input: NotifyNewTicketInternalInput,
  ): Promise<Result<NotifyNewTicketInternalSummary, DomainError>> {
    const ctx = await this.ticketRepo.findContextById(input.ticketId);
    if (!ctx) return ok({ recipients: 0, created: 0 });

    const bidang = await this.bidangRepo.findById(ctx.bidangId);
    const handlers = await this.userRepo.list({ bidangId: ctx.bidangId, aktif: true });
    if (handlers.length === 0) return ok({ recipients: 0, created: 0 });

    const judul = `Tiket baru: ${ctx.kode}`;
    const teks = [
      `"${input.judul}" masuk ke kotak masuk ${bidang?.label ?? "bidang Anda"}.`,
      `Prioritas: ${input.prioritas}.`,
    ].join(" ");

    let created = 0;
    for (const handler of handlers) {
      await this.notifRepo.create({
        judul,
        teks,
        userId: handler.id,
        ticketId: input.ticketId,
      });
      created += 1;
    }

    return ok({ recipients: handlers.length, created });
  }
}

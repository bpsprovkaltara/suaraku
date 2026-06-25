import type { DomainError } from "@/core/errors";
import type { INotificationRepository } from "@/core/repositories/INotificationRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import { ok, type Result } from "@/shared-kernel/result";

export type ReporterInternalEvent = "ASSIGNED" | "DIPROSES" | "SELESAI";

export type NotifyTicketReporterInternalInput = {
  ticketId: string;
  event: ReporterInternalEvent;
  judul: string;
  assigneeName?: string;
};

export type NotifyTicketReporterInternalResult = {
  created: boolean;
  skipped: "no-ticket" | "no-reporter" | null;
};

// Best-effort: notifikasi in-app ke pelapor saat tiket ditugaskan, diproses, atau selesai.
export class NotifyTicketReporterInternal {
  constructor(
    private readonly ticketRepo: ITicketRepository,
    private readonly userRepo: IUserRepository,
    private readonly notifRepo: INotificationRepository,
  ) {}

  async execute(
    input: NotifyTicketReporterInternalInput,
  ): Promise<Result<NotifyTicketReporterInternalResult, DomainError>> {
    const ctx = await this.ticketRepo.findContextById(input.ticketId);
    if (!ctx) return ok({ created: false, skipped: "no-ticket" });

    const pelapor = await this.userRepo.findById(ctx.pelaporId);
    if (!pelapor) return ok({ created: false, skipped: "no-reporter" });

    const copy = this.buildCopy(input, ctx.kode);
    await this.notifRepo.create({
      judul: copy.judul,
      teks: copy.teks,
      userId: ctx.pelaporId,
      ticketId: input.ticketId,
    });

    return ok({ created: true, skipped: null });
  }

  private buildCopy(
    input: NotifyTicketReporterInternalInput,
    kode: string,
  ): { judul: string; teks: string } {
    switch (input.event) {
      case "ASSIGNED":
        return {
          judul: `Tiket ${kode} ditugaskan`,
          teks: `Laporan Anda "${input.judul}" ditugaskan ke ${input.assigneeName ?? "penanggung jawab"}.`,
        };
      case "DIPROSES":
        return {
          judul: `Tiket ${kode} sedang diproses`,
          teks: `Tim sedang menangani "${input.judul}".`,
        };
      case "SELESAI":
        return {
          judul: `Tiket ${kode} selesai`,
          teks: `"${input.judul}" telah diselesaikan. Mohon konfirmasi dan beri penilaian.`,
        };
    }
  }
}

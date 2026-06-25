import type { DomainError } from "@/core/errors";
import type { INotificationRepository } from "@/core/repositories/INotificationRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import { ok, type Result } from "@/shared-kernel/result";

export type NotifyTicketAssigneeInternalInput = {
  ticketId: string;
  judul: string;
  assigneeId: string;
};

export type NotifyTicketAssigneeInternalResult = {
  created: boolean;
  skipped: "no-ticket" | "no-assignee" | null;
};

// Best-effort: notifikasi in-app ke penanggung jawab yang baru ditugaskan.
export class NotifyTicketAssigneeInternal {
  constructor(
    private readonly ticketRepo: ITicketRepository,
    private readonly userRepo: IUserRepository,
    private readonly notifRepo: INotificationRepository,
  ) {}

  async execute(
    input: NotifyTicketAssigneeInternalInput,
  ): Promise<Result<NotifyTicketAssigneeInternalResult, DomainError>> {
    const ctx = await this.ticketRepo.findContextById(input.ticketId);
    if (!ctx) return ok({ created: false, skipped: "no-ticket" });

    const assignee = await this.userRepo.findById(input.assigneeId);
    if (!assignee) return ok({ created: false, skipped: "no-assignee" });

    await this.notifRepo.create({
      judul: `Penugasan tiket ${ctx.kode}`,
      teks: `Anda ditugaskan menangani "${input.judul}".`,
      userId: input.assigneeId,
      ticketId: input.ticketId,
    });

    return ok({ created: true, skipped: null });
  }
}

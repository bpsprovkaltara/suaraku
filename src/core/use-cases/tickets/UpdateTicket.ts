import type { Actor } from "@/core/auth/Actor";
import type { Ticket } from "@/core/entities/Ticket";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
  type DomainError,
} from "@/core/errors";
import type { ITicketRepository, UpdateTicketDTO } from "@/core/repositories/ITicketRepository";
import { canEditTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { isWithinEditWindow } from "@/core/use-cases/edit-window";
import { err, ok, type Result } from "@/shared-kernel/result";

export class UpdateTicket {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(
    actor: Actor,
    kode: string,
    data: UpdateTicketDTO,
  ): Promise<Result<Ticket, DomainError>> {
    const context = await this.repo.findContextByKode(kode);
    if (!context) return err(new NotFoundError("Tiket tidak ditemukan."));

    if (context.pelaporId !== actor.id)
      return err(new AuthorizationError("Hanya pelapor yang dapat mengubah tiket."));
    if (context.assigneeId !== null)
      return err(new ConflictError("Tiket sudah ditugaskan dan tidak dapat diubah."));
    if (!isWithinEditWindow(context.createdAt))
      return err(new ConflictError("Tiket sudah melewati batas 24 jam dan tidak dapat diubah."));
    if (!canEditTicket(actor, context))
      return err(new AuthorizationError("Anda tidak berwenang mengubah tiket ini."));

    return ok(await this.repo.update(context.id, data));
  }
}

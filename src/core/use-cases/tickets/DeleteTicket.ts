import type { Actor } from "@/core/auth/Actor";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
  type DomainError,
} from "@/core/errors";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { canDeleteTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { isWithinEditWindow } from "@/core/use-cases/edit-window";
import { err, ok, type Result } from "@/shared-kernel/result";

export class DeleteTicket {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(actor: Actor, kode: string): Promise<Result<void, DomainError>> {
    const context = await this.repo.findContextByKode(kode);
    if (!context) return err(new NotFoundError("Tiket tidak ditemukan."));

    if (context.pelaporId !== actor.id)
      return err(new AuthorizationError("Hanya pelapor yang dapat menghapus tiket."));
    if (context.assigneeId !== null)
      return err(new ConflictError("Tiket sudah ditugaskan dan tidak dapat dihapus."));
    if (!isWithinEditWindow(context.createdAt))
      return err(new ConflictError("Tiket sudah melewati batas 24 jam dan tidak dapat dihapus."));
    if (!canDeleteTicket(actor, context))
      return err(new AuthorizationError("Anda tidak berwenang menghapus tiket ini."));

    await this.repo.delete(context.id);
    return ok(undefined);
  }
}

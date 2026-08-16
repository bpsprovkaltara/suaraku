import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, NotFoundError, type DomainError } from "@/core/errors";
import type { ITicketRepository, TicketDetailDTO } from "@/core/repositories/ITicketRepository";
import { canViewTicket, redactSuperadminHistoryActors } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

export class GetTicketDetail {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(actor: Actor, kode: string): Promise<Result<TicketDetailDTO, DomainError>> {
    const detail = await this.repo.getDetailByKode(kode);
    if (!detail) return err(new NotFoundError("Tiket tidak ditemukan."));
    if (!canViewTicket(actor, detail))
      return err(new AuthorizationError("Anda tidak memiliki akses untuk melihat tiket ini."));
    return ok(redactSuperadminHistoryActors(detail));
  }
}

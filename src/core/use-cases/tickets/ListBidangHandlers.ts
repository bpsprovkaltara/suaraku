import type { Actor } from "@/core/auth/Actor";
import type { Role } from "@/core/entities/enums";
import { AuthorizationError, NotFoundError, type DomainError } from "@/core/errors";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import { canAssignTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { ok, err, type Result } from "@/shared-kernel/result";

export type HandlerOption = { id: string; nama: string; role: Role };

// Candidate assignees for a ticket: active admins + bidang-scoped pegawai of the
// ticket's bidang. Used to populate the delegation picker; gated on the same
// rule as assignment so a non-delegator cannot enumerate handlers.
export class ListBidangHandlers {
  constructor(
    private readonly repo: ITicketRepository,
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(actor: Actor, kode: string): Promise<Result<HandlerOption[], DomainError>> {
    const ticket = await this.repo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));
    if (!canAssignTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak berwenang."));

    const users = await this.userRepo.list({ bidangId: ticket.bidangId, aktif: true });
    const options = users
      .filter((u) => u.role === "ADMIN" || u.role === "PEGAWAI")
      .map((u) => ({ id: u.id, nama: u.nama, role: u.role }));
    return ok(options);
  }
}

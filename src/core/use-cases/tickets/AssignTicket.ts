import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import { canAssignTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

// Delegates the ticket to a specific handler (admin or bidang-scoped pegawai).
// Only a SUPERADMIN or the ticket's bidang ADMIN may assign; the target must be
// an active handler of the ticket's bidang. Re-assignment is allowed.
export class AssignTicket {
  constructor(
    private readonly repo: ITicketRepository,
    private readonly userRepo: IUserRepository,
  ) {}

  async execute(actor: Actor, kode: string, assigneeId: string): Promise<Result<void, DomainError>> {
    const ticket = await this.repo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));
    if (!canAssignTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak berwenang menugaskan tiket."));

    const target = await this.userRepo.findById(assigneeId);
    if (!target || !target.aktif)
      return err(new ValidationError("Penerima tugas tidak valid."));
    const isHandler =
      (target.role === "ADMIN" || target.role === "PEGAWAI") &&
      target.bidangId === ticket.bidangId;
    if (!isHandler)
      return err(new ValidationError("Penerima tugas harus admin atau pegawai bidang terkait."));

    await this.repo.assign(ticket.id, target.id, {
      tipe: "STATUS",
      teks: `Tiket ditugaskan kepada ${target.nama}.`,
      userId: actor.id,
    });
    return ok(undefined);
  }
}

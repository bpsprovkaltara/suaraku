import { NotFoundError, type DomainError } from "@/core/errors";
import type { ITicketRepository, TicketDetailDTO } from "@/core/repositories/ITicketRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class GetTicketDetail {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(kode: string): Promise<Result<TicketDetailDTO, DomainError>> {
    const detail = await this.repo.getDetailByKode(kode);
    if (!detail) return err(new NotFoundError("Tiket tidak ditemukan."));
    return ok(detail);
  }
}

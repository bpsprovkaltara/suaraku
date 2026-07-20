import type { DomainError } from "@/core/errors";
import type { ITicketRepository, TicketMineFilter, TicketRowDTO } from "@/core/repositories/ITicketRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListMyTickets {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(
    userId: string,
    filter?: TicketMineFilter,
  ): Promise<Result<TicketRowDTO[], DomainError>> {
    return ok(await this.repo.listMine(userId, filter));
  }
}

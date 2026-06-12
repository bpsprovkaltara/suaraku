import type { DomainError } from "@/core/errors";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class CountMyActiveTickets {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(userId: string): Promise<Result<number, DomainError>> {
    return ok(await this.repo.countMyActive(userId));
  }
}

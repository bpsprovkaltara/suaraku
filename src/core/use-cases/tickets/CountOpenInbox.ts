import type { DomainError } from "@/core/errors";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class CountOpenInbox {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(bidangId: string | null): Promise<Result<number, DomainError>> {
    return ok(await this.repo.countInboxOpen(bidangId));
  }
}

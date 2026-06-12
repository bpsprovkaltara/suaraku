import { NotFoundError, type DomainError } from "@/core/errors";
import type { IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class DeleteWebhook {
  constructor(private readonly repo: IWebhookRepository) {}

  async execute(id: string): Promise<Result<void, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Webhook tidak ditemukan."));
    await this.repo.delete(id);
    return ok(undefined);
  }
}

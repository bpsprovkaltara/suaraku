import type { Webhook } from "@/core/entities/Webhook";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class GetWebhook {
  constructor(private readonly repo: IWebhookRepository) {}

  async execute(id: string): Promise<Result<Webhook, DomainError>> {
    const webhook = await this.repo.findById(id);
    if (!webhook) return err(new NotFoundError("Webhook tidak ditemukan."));
    return ok(webhook);
  }
}

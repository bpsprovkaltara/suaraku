import type { Webhook } from "@/core/entities/Webhook";
import type { DomainError } from "@/core/errors";
import type { CreateWebhookDTO, IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class CreateWebhook {
  constructor(private readonly repo: IWebhookRepository) {}

  async execute(data: CreateWebhookDTO): Promise<Result<Webhook, DomainError>> {
    return ok(await this.repo.create(data));
  }
}

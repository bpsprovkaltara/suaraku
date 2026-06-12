import type { Webhook } from "@/core/entities/Webhook";
import type { DomainError } from "@/core/errors";
import type { IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListWebhooks {
  constructor(private readonly repo: IWebhookRepository) {}

  async execute(): Promise<Result<Webhook[], DomainError>> {
    return ok(await this.repo.list());
  }
}

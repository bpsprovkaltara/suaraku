import type { Webhook } from "@/core/entities/Webhook";
import { ValidationError, type DomainError } from "@/core/errors";
import type { CreateWebhookDTO, IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { assertSafeWebhookUrl } from "@/shared-kernel/safe-webhook-url";
import { err, ok, type Result } from "@/shared-kernel/result";

export class CreateWebhook {
  constructor(private readonly repo: IWebhookRepository) {}

  async execute(data: CreateWebhookDTO): Promise<Result<Webhook, DomainError>> {
    try {
      assertSafeWebhookUrl(data.url);
    } catch (e) {
      return err(new ValidationError(e instanceof Error ? e.message : "URL tidak aman."));
    }
    return ok(await this.repo.create(data));
  }
}

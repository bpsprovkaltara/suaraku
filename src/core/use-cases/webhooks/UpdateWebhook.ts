import type { Webhook } from "@/core/entities/Webhook";
import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IWebhookRepository, UpdateWebhookDTO } from "@/core/repositories/IWebhookRepository";
import { assertSafeWebhookUrl } from "@/shared-kernel/safe-webhook-url";
import { err, ok, type Result } from "@/shared-kernel/result";

export class UpdateWebhook {
  constructor(private readonly repo: IWebhookRepository) {}

  async execute(id: string, data: UpdateWebhookDTO): Promise<Result<Webhook, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Webhook tidak ditemukan."));

    if (data.url !== undefined) {
      try {
        assertSafeWebhookUrl(data.url);
      } catch (e) {
        return err(new ValidationError(e instanceof Error ? e.message : "URL tidak aman."));
      }
    }

    current.update(data);
    return ok(await this.repo.update(id, data));
  }
}

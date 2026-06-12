import type { Webhook } from "@/core/entities/Webhook";
import { NotFoundError, type DomainError } from "@/core/errors";
import type { IWebhookRepository, UpdateWebhookDTO } from "@/core/repositories/IWebhookRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class UpdateWebhook {
  constructor(private readonly repo: IWebhookRepository) {}

  async execute(id: string, data: UpdateWebhookDTO): Promise<Result<Webhook, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Webhook tidak ditemukan."));
    current.update(data);
    return ok(await this.repo.update(id, data));
  }
}

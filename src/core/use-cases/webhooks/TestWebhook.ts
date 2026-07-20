import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { assertSafeWebhookUrl } from "@/shared-kernel/safe-webhook-url";
import { err, ok, type Result } from "@/shared-kernel/result";

export type TestWebhookResult = { ok: true; status: number };

/** Fire a single test POST to a configured webhook (SSRF-safe). */
export class TestWebhook {
  constructor(private readonly repo: IWebhookRepository) {}

  async execute(id: string): Promise<Result<TestWebhookResult, DomainError>> {
    const hook = await this.repo.findById(id);
    if (!hook) return err(new NotFoundError("Webhook tidak ditemukan."));

    const props = hook.toJSON();
    let url: URL;
    try {
      url = assertSafeWebhookUrl(props.url);
    } catch (e) {
      return err(new ValidationError(e instanceof Error ? e.message : "URL tidak aman."));
    }

    try {
      const res = await fetch(url.toString(), {
        method: "POST",
        headers: { "Content-Type": "application/json", "User-Agent": "Suaraku-Webhook/1.0" },
        body: JSON.stringify({
          event: "TIKET_BARU",
          data: { test: true, webhookId: id },
          at: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) {
        return err(new ValidationError(`Endpoint merespons HTTP ${res.status}.`));
      }
      return ok({ ok: true, status: res.status });
    } catch (e) {
      return err(
        new ValidationError(e instanceof Error ? e.message : "Gagal menghubungi endpoint."),
      );
    }
  }
}

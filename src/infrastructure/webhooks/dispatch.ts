import type { NotifEvent } from "@/core/entities/enums";
import type { IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { assertSafeWebhookUrl } from "@/shared-kernel/safe-webhook-url";
import { logError } from "@/infrastructure/logging/logger";

export type WebhookDispatchPayload = {
  event: NotifEvent;
  data: Record<string, unknown>;
  at: string;
};

/** Best-effort fan-out to active webhooks subscribed to `event`. Never throws. */
export async function dispatchWebhooks(
  repo: IWebhookRepository,
  event: NotifEvent,
  data: Record<string, unknown>,
): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;
  const hooks = (await repo.list()).filter(
    (h) => h.toJSON().aktif && h.toJSON().events.includes(event),
  );

  const body: WebhookDispatchPayload = {
    event,
    data,
    at: new Date().toISOString(),
  };

  await Promise.all(
    hooks.map(async (hook) => {
      const props = hook.toJSON();
      try {
        const url = assertSafeWebhookUrl(props.url);
        const res = await fetch(url.toString(), {
          method: "POST",
          headers: { "Content-Type": "application/json", "User-Agent": "Suaraku-Webhook/1.0" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(8_000),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        sent += 1;
      } catch (e) {
        failed += 1;
        logError("Webhook dispatch gagal", { webhookId: props.id, url: props.url, event }, e);
      }
    }),
  );

  return { sent, failed };
}

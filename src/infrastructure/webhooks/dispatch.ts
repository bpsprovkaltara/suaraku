import type { NotifEvent } from "@/core/entities/enums";
import type { IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { postWebhookAman, type PostWebhookDeps } from "@/shared-kernel/safe-webhook-post";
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
  opts: { at?: Date; deps?: PostWebhookDeps } = {},
): Promise<{ sent: number; failed: number }> {
  let sent = 0;
  let failed = 0;
  const hooks = (await repo.list()).filter(
    (h) => h.toJSON().aktif && h.toJSON().events.includes(event),
  );

  const body: WebhookDispatchPayload = {
    event,
    data,
    at: (opts.at ?? new Date()).toISOString(),
  };

  await Promise.all(
    hooks.map(async (hook) => {
      const props = hook.toJSON();
      try {
        const res = await postWebhookAman(props.url, body, opts.deps);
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

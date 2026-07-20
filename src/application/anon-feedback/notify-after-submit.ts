import { PrismaWebhookRepository } from "@/infrastructure/database/repositories/PrismaWebhookRepository";
import { dispatchWebhooks } from "@/infrastructure/webhooks/dispatch";
import { logError } from "@/infrastructure/logging/logger";

/**
 * Best-effort outbound webhook after anonymous feedback submit.
 * Payload is zero-knowledge: no submitter identity, no row id.
 */
export async function notifyAfterAnonFeedbackSubmitted(input: {
  kategoriBebas: string | null;
  createdAt: Date;
}): Promise<void> {
  try {
    await dispatchWebhooks(new PrismaWebhookRepository(), "ANON_MASUK", {
      kategoriBebas: input.kategoriBebas,
      createdAt: input.createdAt.toISOString(),
    });
  } catch (e) {
    logError("Gagal dispatch webhook ide/masukan masuk", {}, e);
  }
}

import type { TicketStatus } from "@/core/entities/enums";
import { PrismaWebhookRepository } from "@/infrastructure/database/repositories/PrismaWebhookRepository";
import { dispatchWebhooks } from "@/infrastructure/webhooks/dispatch";
import { logError } from "@/infrastructure/logging/logger";

/** Best-effort outbound webhooks after a ticket status transition. Never throws. */
export async function notifyAfterTicketStatusChanged(input: {
  ticketId: string;
  kode: string;
  judul: string;
  status: TicketStatus;
}): Promise<void> {
  const payload = {
    ticketId: input.ticketId,
    kode: input.kode,
    judul: input.judul,
    status: input.status,
  };

  try {
    await dispatchWebhooks(new PrismaWebhookRepository(), "PERUBAHAN_STATUS", payload);
  } catch (e) {
    logError("Gagal dispatch webhook perubahan status", { kode: input.kode, status: input.status }, e);
  }

  if (input.status === "SELESAI") {
    try {
      await dispatchWebhooks(new PrismaWebhookRepository(), "TIKET_SELESAI", payload);
    } catch (e) {
      logError("Gagal dispatch webhook tiket selesai", { kode: input.kode }, e);
    }
  }
}

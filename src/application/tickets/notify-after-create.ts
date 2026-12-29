import { kabarkanTiket } from "@/application/notifications/kabarkan";
import type { Priority } from "@/core/entities/enums";
import { PrismaWebhookRepository } from "@/infrastructure/database/repositories/PrismaWebhookRepository";
import { dispatchWebhooks } from "@/infrastructure/webhooks/dispatch";
import { logError } from "@/infrastructure/logging/logger";

/** Best-effort notifikasi (aplikasi, push, WA admin bidang) + webhook keluar setelah tiket dibuat. Tidak pernah throw. */
export async function notifyAfterTicketCreated(input: {
  ticketId: string;
  judul: string;
  prioritas: Priority;
}): Promise<void> {
  await kabarkanTiket("tiket baru", { ticketId: input.ticketId }, (k) => k.tiketBaru(input.ticketId));

  try {
    await dispatchWebhooks(new PrismaWebhookRepository(), "TIKET_BARU", {
      ticketId: input.ticketId,
      judul: input.judul,
      prioritas: input.prioritas,
    });
  } catch (e) {
    logError("Gagal dispatch webhook tiket baru", { ticketId: input.ticketId }, e);
  }
}

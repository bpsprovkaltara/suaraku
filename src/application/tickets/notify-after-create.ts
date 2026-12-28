import {
  resolveNotifyNewTicketAdminsUseCase,
  resolveNotifyNewTicketInternalUseCase,
} from "@/application/composition/notifications";
import type { Priority } from "@/core/entities/enums";
import { PrismaWebhookRepository } from "@/infrastructure/database/repositories/PrismaWebhookRepository";
import { dispatchWebhooks } from "@/infrastructure/webhooks/dispatch";
import { logError } from "@/infrastructure/logging/logger";

/** Best-effort WA + in-app + outbound webhook fan-out after ticket create. Never throws. */
export async function notifyAfterTicketCreated(input: {
  ticketId: string;
  judul: string;
  prioritas: Priority;
}): Promise<void> {
  try {
    const notif = await resolveNotifyNewTicketAdminsUseCase().execute({
      ticketId: input.ticketId,
      judul: input.judul,
      prioritas: input.prioritas,
    });
    if (notif.ok && notif.value.recipients === 0) {
      logError("Notifikasi WA dilewati: tidak ada penanggung jawab yang bisa dihubungi", {
        ticketId: input.ticketId,
      });
    }
  } catch (e) {
    logError("Gagal kirim notifikasi WA tiket", { ticketId: input.ticketId }, e);
  }

  try {
    await resolveNotifyNewTicketInternalUseCase().execute({
      ticketId: input.ticketId,
      judul: input.judul,
      prioritas: input.prioritas,
    });
  } catch (e) {
    logError("Gagal buat notifikasi in-app tiket baru", { ticketId: input.ticketId }, e);
  }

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

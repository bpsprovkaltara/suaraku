import { ProcessTicketSla } from "@/core/use-cases/sla/ProcessTicketSla";
import { PrismaNotifikasiTiketRepository } from "@/infrastructure/database/repositories/PrismaNotifikasiTiketRepository";
import { PrismaTicketSlaRepository } from "@/infrastructure/database/repositories/PrismaTicketSlaRepository";
import { PrismaWebhookRepository } from "@/infrastructure/database/repositories/PrismaWebhookRepository";
import { dispatchWebhooks } from "@/infrastructure/webhooks/dispatch";
import { appPublicUrl, resolveTerbitkanNotifikasi } from "./notifikasi";

export const resolveProcessTicketSlaUseCase = () =>
  new ProcessTicketSla(
    new PrismaTicketSlaRepository(),
    new PrismaNotifikasiTiketRepository(),
    resolveTerbitkanNotifikasi(),
    { baseUrl: appPublicUrl() },
    (event, data) => dispatchWebhooks(new PrismaWebhookRepository(), event, data),
  );

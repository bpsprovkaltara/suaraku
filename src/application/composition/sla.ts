import { ProcessTicketSla } from "@/core/use-cases/sla/ProcessTicketSla";
import { PrismaNotificationRepository } from "@/infrastructure/database/repositories/PrismaNotificationRepository";
import { PrismaTicketSlaRepository } from "@/infrastructure/database/repositories/PrismaTicketSlaRepository";
import { PrismaUserRepository } from "@/infrastructure/database/repositories/PrismaUserRepository";
import { PrismaWaNotificationRepository } from "@/infrastructure/database/repositories/PrismaWaNotificationRepository";
import { PrismaWebhookRepository } from "@/infrastructure/database/repositories/PrismaWebhookRepository";
import { ReminderNotifier } from "@/infrastructure/notifications/ReminderNotifier";
import { dispatchWebhooks } from "@/infrastructure/webhooks/dispatch";

// Base URL suaraku untuk tautan tiket dan callback status WA dari new-reminder.
const appPublicUrl = () => process.env.APP_PUBLIC_URL ?? process.env.NEXTAUTH_URL ?? "";

export const resolveProcessTicketSlaUseCase = () =>
  new ProcessTicketSla(
    new PrismaTicketSlaRepository(),
    new PrismaUserRepository(),
    new PrismaNotificationRepository(),
    new PrismaWaNotificationRepository(),
    new ReminderNotifier(),
    appPublicUrl(),
    (event, data) => dispatchWebhooks(new PrismaWebhookRepository(), event, data),
  );

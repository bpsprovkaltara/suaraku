import { CreateNotification } from "@/core/use-cases/notifications/CreateNotification";
import { ListNotifications } from "@/core/use-cases/notifications/ListNotifications";
import { MarkAllNotificationsRead } from "@/core/use-cases/notifications/MarkAllNotificationsRead";
import { MarkNotificationRead } from "@/core/use-cases/notifications/MarkNotificationRead";
import { ListWaNotifications } from "@/core/use-cases/notifications/ListWaNotifications";
import { NotifyNewTicketAdmins } from "@/core/use-cases/notifications/NotifyNewTicketAdmins";
import { NotifyTicketReporter } from "@/core/use-cases/notifications/NotifyTicketReporter";
import { RecordWaDeliveryStatus } from "@/core/use-cases/notifications/RecordWaDeliveryStatus";
import { PrismaBidangRepository } from "@/infrastructure/database/repositories/PrismaBidangRepository";
import { PrismaNotificationRepository } from "@/infrastructure/database/repositories/PrismaNotificationRepository";
import { PrismaTicketRepository } from "@/infrastructure/database/repositories/PrismaTicketRepository";
import { PrismaUserRepository } from "@/infrastructure/database/repositories/PrismaUserRepository";
import { PrismaWaNotificationRepository } from "@/infrastructure/database/repositories/PrismaWaNotificationRepository";
import { ReminderNotifier } from "@/infrastructure/notifications/ReminderNotifier";

const repo = () => new PrismaNotificationRepository();

export const resolveListNotificationsUseCase = () => new ListNotifications(repo());
export const resolveMarkNotificationReadUseCase = () => new MarkNotificationRead(repo());
export const resolveMarkAllNotificationsReadUseCase = () => new MarkAllNotificationsRead(repo());
export const resolveCreateNotificationUseCase = () => new CreateNotification(repo());

// Base URL suaraku yang dapat dijangkau worker new-reminder untuk callback.
const appPublicUrl = () => process.env.APP_PUBLIC_URL ?? process.env.NEXTAUTH_URL ?? "";

export const resolveNotifyNewTicketAdminsUseCase = () =>
  new NotifyNewTicketAdmins(
    new PrismaTicketRepository(),
    new PrismaUserRepository(),
    new PrismaBidangRepository(),
    new PrismaWaNotificationRepository(),
    new ReminderNotifier(),
    appPublicUrl(),
  );

export const resolveNotifyTicketReporterUseCase = () =>
  new NotifyTicketReporter(
    new PrismaTicketRepository(),
    new PrismaUserRepository(),
    new PrismaBidangRepository(),
    new PrismaWaNotificationRepository(),
    new ReminderNotifier(),
    appPublicUrl(),
  );

export const resolveRecordWaDeliveryStatusUseCase = () =>
  new RecordWaDeliveryStatus(new PrismaWaNotificationRepository());

export const resolveListWaNotificationsUseCase = () =>
  new ListWaNotifications(new PrismaWaNotificationRepository());

import { ListNotifications } from "@/core/use-cases/notifications/ListNotifications";
import { MarkAllNotificationsRead } from "@/core/use-cases/notifications/MarkAllNotificationsRead";
import { MarkNotificationRead } from "@/core/use-cases/notifications/MarkNotificationRead";
import { ListWaNotifications } from "@/core/use-cases/notifications/ListWaNotifications";
import { RecordWaDeliveryStatus } from "@/core/use-cases/notifications/RecordWaDeliveryStatus";
import { RetryWaNotification } from "@/core/use-cases/notifications/RetryWaNotification";
import { PrismaNotificationRepository } from "@/infrastructure/database/repositories/PrismaNotificationRepository";
import { PrismaWaNotificationRepository } from "@/infrastructure/database/repositories/PrismaWaNotificationRepository";
import { ReminderNotifier } from "@/infrastructure/notifications/ReminderNotifier";
import { appPublicUrl } from "./notifikasi";

// Notifikasi tiket kini disusun lewat composition/notifikasi.ts (outbox).

const repo = () => new PrismaNotificationRepository();

export const resolveListNotificationsUseCase = () => new ListNotifications(repo());
export const resolveMarkNotificationReadUseCase = () => new MarkNotificationRead(repo());
export const resolveMarkAllNotificationsReadUseCase = () => new MarkAllNotificationsRead(repo());

export const resolveRecordWaDeliveryStatusUseCase = () =>
  new RecordWaDeliveryStatus(new PrismaWaNotificationRepository());

export const resolveListWaNotificationsUseCase = () =>
  new ListWaNotifications(new PrismaWaNotificationRepository());

export const resolveRetryWaNotificationUseCase = () =>
  new RetryWaNotification(
    new PrismaWaNotificationRepository(),
    new ReminderNotifier(),
    appPublicUrl(),
  );

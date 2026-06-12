import { CreateNotification } from "@/core/use-cases/notifications/CreateNotification";
import { ListNotifications } from "@/core/use-cases/notifications/ListNotifications";
import { MarkAllNotificationsRead } from "@/core/use-cases/notifications/MarkAllNotificationsRead";
import { MarkNotificationRead } from "@/core/use-cases/notifications/MarkNotificationRead";
import { PrismaNotificationRepository } from "@/infrastructure/database/repositories/PrismaNotificationRepository";

const repo = () => new PrismaNotificationRepository();

export const resolveListNotificationsUseCase = () => new ListNotifications(repo());
export const resolveMarkNotificationReadUseCase = () => new MarkNotificationRead(repo());
export const resolveMarkAllNotificationsReadUseCase = () => new MarkAllNotificationsRead(repo());
export const resolveCreateNotificationUseCase = () => new CreateNotification(repo());

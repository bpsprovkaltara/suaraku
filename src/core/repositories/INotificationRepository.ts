import type { Notification } from "@/core/entities/Notification";

export type CreateNotificationDTO = {
  judul: string;
  teks: string;
  userId: string;
  ticketId?: string | null;
};

export type NotificationFilter = {
  unreadOnly?: boolean;
};

export interface INotificationRepository {
  create(data: CreateNotificationDTO): Promise<Notification>;
  findById(id: string): Promise<Notification | null>;
  listByUser(userId: string, filter?: NotificationFilter): Promise<Notification[]>;
  countUnread(userId: string): Promise<number>;
  markRead(id: string): Promise<Notification>;
  markAllRead(userId: string): Promise<number>;
}

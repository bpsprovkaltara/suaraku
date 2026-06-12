import { ValidationError } from "@/core/errors";

// Notification — a per-user inbox message, optionally linked to a ticket.

export type NotificationProps = {
  id: string;
  judul: string;
  teks: string;
  dibaca: boolean;
  userId: string;
  ticketId: string | null;
  createdAt: Date;
};

export class Notification {
  private constructor(private readonly props: NotificationProps) {}

  static create(props: NotificationProps): Notification {
    const entity = new Notification(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (!this.props.judul.trim()) throw new ValidationError("Judul notifikasi wajib diisi.");
    if (!this.props.userId.trim()) throw new ValidationError("Notifikasi harus memiliki pemilik.");
  }

  get id(): string {
    return this.props.id;
  }
  get userId(): string {
    return this.props.userId;
  }
  get dibaca(): boolean {
    return this.props.dibaca;
  }

  markRead(): Notification {
    return Notification.create({ ...this.props, dibaca: true });
  }

  toJSON(): NotificationProps {
    return { ...this.props };
  }
}

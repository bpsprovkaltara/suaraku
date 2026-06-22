import { ValidationError } from "@/core/errors";
import type { WaStatus } from "@/core/entities/enums";

// WaNotification — jejak audit satu pesan WhatsApp keluar via layanan new-reminder.
// reminderId di-set setelah enqueue berhasil; status mengikuti callback worker.

export type WaNotificationProps = {
  id: string;
  reminderId: string | null;
  phone: string;
  message: string;
  status: WaStatus;
  idempotencyKey: string;
  lastError: string | null;
  sentAt: Date | null;
  ticketId: string | null;
  recipientUserId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export class WaNotification {
  private constructor(private readonly props: WaNotificationProps) {}

  static create(props: WaNotificationProps): WaNotification {
    const entity = new WaNotification(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (!this.props.phone.trim()) throw new ValidationError("Nomor tujuan wajib diisi.");
    if (!this.props.message.trim()) throw new ValidationError("Isi pesan wajib diisi.");
    if (!this.props.idempotencyKey.trim())
      throw new ValidationError("idempotencyKey wajib diisi.");
  }

  get id(): string {
    return this.props.id;
  }
  get reminderId(): string | null {
    return this.props.reminderId;
  }
  get status(): WaStatus {
    return this.props.status;
  }
  get idempotencyKey(): string {
    return this.props.idempotencyKey;
  }

  toJSON(): WaNotificationProps {
    return { ...this.props };
  }
}

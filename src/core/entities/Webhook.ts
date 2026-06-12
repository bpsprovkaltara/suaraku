import type { NotifEvent } from "@/core/entities/enums";
import { ValidationError } from "@/core/errors";

// Webhook — an outbound notification subscription for selected events.

export type WebhookProps = {
  id: string;
  nama: string;
  url: string;
  events: NotifEvent[];
  aktif: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type WebhookMutableProps = Omit<WebhookProps, "id" | "createdAt" | "updatedAt">;

export class Webhook {
  private constructor(private readonly props: WebhookProps) {}

  static create(props: WebhookProps): Webhook {
    const entity = new Webhook(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (!this.props.nama.trim()) throw new ValidationError("Nama webhook wajib diisi.");
    if (!/^https?:\/\/.+/.test(this.props.url.trim()))
      throw new ValidationError("URL webhook harus diawali http(s)://.");
  }

  get id(): string {
    return this.props.id;
  }

  update(patch: Partial<WebhookMutableProps>): Webhook {
    return Webhook.create({ ...this.props, ...patch, updatedAt: new Date() });
  }

  toJSON(): WebhookProps {
    return { ...this.props };
  }
}

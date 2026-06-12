import type { NotifEvent } from "@/core/entities/enums";
import type { Webhook } from "@/core/entities/Webhook";

export type CreateWebhookDTO = {
  nama: string;
  url: string;
  events: NotifEvent[];
  aktif?: boolean;
};

export type UpdateWebhookDTO = Partial<CreateWebhookDTO>;

export interface IWebhookRepository {
  create(data: CreateWebhookDTO): Promise<Webhook>;
  findById(id: string): Promise<Webhook | null>;
  list(): Promise<Webhook[]>;
  update(id: string, data: UpdateWebhookDTO): Promise<Webhook>;
  delete(id: string): Promise<void>;
}

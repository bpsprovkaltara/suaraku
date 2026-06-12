import { z } from "zod";

const notifEvent = z.enum([
  "TIKET_BARU",
  "PERUBAHAN_STATUS",
  "TIKET_SELESAI",
  "SLA_TERLAMPAUI",
  "ANON_MASUK",
]);

export const createWebhookSchema = z.object({
  nama: z.string().trim().min(1).max(80),
  url: z.string().trim().url("URL tidak valid.").max(500),
  events: z.array(notifEvent).min(1, "Pilih minimal satu event."),
  aktif: z.boolean().optional(),
});

export const updateWebhookSchema = createWebhookSchema.partial();

export type CreateWebhookInput = z.infer<typeof createWebhookSchema>;
export type UpdateWebhookInput = z.infer<typeof updateWebhookSchema>;

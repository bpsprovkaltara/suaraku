import { z } from "zod";

// Payload callback dari worker new-reminder saat status notifikasi terminal.
export const waWebhookSchema = z.object({
  id: z.string().min(1),
  phone: z.string().optional(),
  status: z.enum(["QUEUED", "SENT", "FAILED", "EXPIRED"]),
  event: z.string().optional(),
  sentAt: z.string().nullish(),
  error: z.string().nullish(),
  timestamp: z.string().optional(),
});

export type WaWebhookPayload = z.infer<typeof waWebhookSchema>;

// Pendaftaran perangkat push dari /m (Firebase Installation ID).
export const perangkatPushSchema = z.object({
  fid: z.string().trim().min(10).max(256),
  platform: z.enum(["WEB", "ANDROID", "IOS"]).default("WEB"),
});

export const hapusPerangkatPushSchema = z.object({
  fid: z.string().trim().min(10).max(256),
});

export const preferensiNotifikasiSchema = z.object({
  waDimatikan: z.boolean(),
});

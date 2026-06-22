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

import type {
  INotifier,
  SendNotificationInput,
  SendNotificationResult,
} from "@/core/services/INotifier";
import { logError } from "@/infrastructure/logging/logger";

// Adapter ke REST API new-reminder (POST /api/v1/notifications). Hanya
// meng-enqueue; pengiriman WhatsApp aktual dilakukan worker new-reminder.
export class ReminderNotifier implements INotifier {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor(
    baseUrl = process.env.REMINDER_API_URL ?? "",
    apiKey = process.env.REMINDER_API_KEY ?? "",
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
    this.apiKey = apiKey;
  }

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    if (!this.baseUrl || !this.apiKey) {
      throw new Error("REMINDER_API_URL / REMINDER_API_KEY belum dikonfigurasi.");
    }

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}/api/v1/notifications`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: input.phone,
          message: input.message,
          idempotencyKey: input.idempotencyKey,
          callbackUrl: input.callbackUrl,
        }),
      });
    } catch (e) {
      logError("Gagal menghubungi layanan reminder", { phone: input.phone }, e);
      throw e instanceof Error ? e : new Error(String(e));
    }

    const json = (await res.json().catch(() => null)) as
      | { ok?: boolean; error?: string; notification?: { id: string; status: string } }
      | null;

    if (!res.ok || !json?.ok || !json.notification) {
      const reason = json?.error ?? `HTTP ${res.status}`;
      throw new Error(`Enqueue notifikasi gagal: ${reason}`);
    }

    return { id: json.notification.id, status: json.notification.status };
  }
}

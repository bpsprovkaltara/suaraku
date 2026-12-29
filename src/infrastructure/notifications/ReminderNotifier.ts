import type {
  INotifier,
  SendNotificationInput,
  SendNotificationResult,
} from "@/core/ports/INotifier";
import { logError } from "@/infrastructure/logging/logger";
import {
  readNewReminderSendConfig,
  type NewReminderSendConfig,
} from "@/infrastructure/notifications/new-reminder-config";

// Kode galat new-reminder berbentuk snake_case pendek. Selain itu tidak
// diteruskan, agar isi respons asing tidak masuk ke log atau baris audit.
function errorCode(value: unknown, status: number): string {
  return typeof value === "string" && /^[a-z0-9_]{1,64}$/.test(value) ? value : `HTTP ${status}`;
}

// Adapter ke REST API new-reminder (POST /api/v1/notifications). Hanya
// meng-enqueue; pengiriman WhatsApp aktual dilakukan worker new-reminder.
export class ReminderNotifier implements INotifier {
  constructor(
    private readonly config: NewReminderSendConfig | null = readNewReminderSendConfig(),
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly timeoutMs = 15_000,
  ) {}

  async send(input: SendNotificationInput): Promise<SendNotificationResult> {
    if (!this.config) {
      throw new Error("NEW_REMINDER_BASE_URL / NEW_REMINDER_API_KEY belum dikonfigurasi.");
    }

    let res: Response;
    try {
      res = await this.fetchImpl(`${this.config.baseUrl}/api/v1/notifications`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipient: input.recipient,
          message: input.message,
          topic: input.topic,
          priority: input.priority,
          idempotencyKey: input.idempotencyKey,
          callbackUrl: input.callbackUrl,
          ...(input.sensitive ? { sensitive: true } : {}),
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
        // Jangan ikuti redirect: header Authorization tidak boleh pindah host.
        redirect: "error",
        cache: "no-store",
      });
    } catch (e) {
      // Tanpa nomor atau isi pesan: cukup kunci idempotensi untuk menelusuri.
      logError("Gagal menghubungi layanan reminder", { idempotencyKey: input.idempotencyKey }, e);
      throw new Error("Enqueue notifikasi gagal: gateway_unreachable");
    }

    const json = (await res.json().catch(() => null)) as
      | { ok?: boolean; error?: unknown; notification?: { id?: unknown; status?: unknown } }
      | null;
    const id = json?.notification?.id;
    const status = json?.notification?.status;

    if (!res.ok || !json?.ok || typeof id !== "string" || !id) {
      throw new Error(`Enqueue notifikasi gagal: ${errorCode(json?.error, res.status)}`);
    }

    return { id, status: typeof status === "string" ? status : "QUEUED" };
  }
}

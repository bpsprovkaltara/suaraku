import { NextResponse, type NextRequest } from "next/server";

import { resolveRecordWaDeliveryStatusUseCase } from "@/application/composition/notifications";
import type { WaStatus } from "@/core/entities/enums";
import { readNewReminderWebhookSecrets } from "@/infrastructure/notifications/new-reminder-config";
import { verifyWebhookSignatureAny } from "@/infrastructure/notifications/verify-webhook-signature";
import { logError, logWarn } from "@/infrastructure/logging/logger";
import { waWebhookSchema } from "@/shared/validations/notification.validation";

// Public webhook (lihat PUBLIC_PREFIXES di proxy.ts). Callback status pengiriman
// WA dari worker new-reminder. Verifikasi HMAC atas raw body sebelum diproses.
export async function POST(req: NextRequest) {
  const secrets = readNewReminderWebhookSecrets();
  const raw = await req.text();
  const signature = req.headers.get("x-signature");

  if (!verifyWebhookSignatureAny(raw, signature, secrets)) {
    logWarn("Webhook new-reminder ditolak: signature tidak valid");
    return NextResponse.json({ error: "invalid signature" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const parsed = waWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid payload" }, { status: 400 });
  }

  try {
    await resolveRecordWaDeliveryStatusUseCase().execute({
      reminderId: parsed.data.id,
      status: parsed.data.status as WaStatus,
      sentAt: parsed.data.sentAt ? new Date(parsed.data.sentAt) : null,
      error: parsed.data.error ?? null,
    });
  } catch (e) {
    logError("Gagal menyimpan status webhook WA", { reminderId: parsed.data.id }, e);
    // Balas 500 agar new-reminder mencoba ulang.
    return NextResponse.json({ error: "internal error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

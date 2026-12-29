import { WaStatus } from "@/core/entities/enums";
import type {
  INotifier,
  NotificationPriority,
  NotificationRecipient,
} from "@/core/ports/INotifier";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";

// Topik pesan, tampil sebagai header `*[SUARAKU · <topik>]*` di WhatsApp.
export const WA_TOPIC = {
  TIKET: "Layanan Tiket",
  AKUN: "Akun Suaraku",
} as const;

// Penerima WA yang sudah ditentukan alamatnya. Tepat satu dari
// `menaraPegawaiId` / `phone` terisi, sama dengan isi `recipient`.
export type WaTarget = {
  userId: string;
  recipient: NotificationRecipient;
  menaraPegawaiId: string | null;
  phone: string | null;
};

type WaUser = { id: string; menaraPegawaiId: string | null; nomorWa: string | null };

// Akun tertaut Menara dialamatkan dengan ID Menara, sehingga new-reminder
// memakai nomor terbaru dari Menara. Nomor lokal hanya untuk akun yang tidak
// tertaut. `null` berarti user tidak bisa dihubungi lewat WA.
export function waTargetFor(user: WaUser): WaTarget | null {
  const menaraPegawaiId = user.menaraPegawaiId?.trim();
  if (menaraPegawaiId) {
    return { userId: user.id, recipient: { menaraPegawaiId }, menaraPegawaiId, phone: null };
  }
  const phone = user.nomorWa?.trim();
  if (phone) return { userId: user.id, recipient: { phone }, menaraPegawaiId: null, phone };
  return null;
}

// Alamat yang dipanggil worker new-reminder saat status pesan sudah final.
export function waCallbackUrl(appPublicUrl: string): string | undefined {
  const base = appPublicUrl.trim().replace(/\/+$/, "");
  return base ? `${base}/api/webhooks/new-reminder` : undefined;
}

export function coerceWaStatus(value: string): WaStatus {
  const upper = value.toUpperCase();
  return (Object.values(WaStatus) as string[]).includes(upper)
    ? (upper as WaStatus)
    : WaStatus.QUEUED;
}

// Isi yang disimpan di baris audit untuk pesan sensitif. Pesan seperti ini
// tidak bisa dikirim ulang dari halaman pemantauan.
export const PESAN_DISEMBUNYIKAN = "[isi pesan disembunyikan]";

export type DeliverWaInput = {
  to: WaTarget;
  message: string;
  topic: string;
  priority: NotificationPriority;
  idempotencyKey: string;
  callbackUrl?: string;
  ticketId?: string | null;
  // true = isi pesan tidak disimpan, baik di sini maupun di new-reminder.
  sensitive?: boolean;
};

// Catat baris audit WaNotification, lalu enqueue ke new-reminder. Tidak pernah
// melempar karena kegagalan kirim: galat tersimpan di baris audit.
// `true` berarti pesan berhasil diantrekan.
export async function deliverWa(
  deps: { waRepo: IWaNotificationRepository; notifier: INotifier },
  input: DeliverWaInput,
): Promise<boolean> {
  const record = await deps.waRepo.create({
    phone: input.to.phone,
    menaraPegawaiId: input.to.menaraPegawaiId,
    topic: input.topic,
    message: input.sensitive ? PESAN_DISEMBUNYIKAN : input.message,
    idempotencyKey: input.idempotencyKey,
    ticketId: input.ticketId ?? null,
    recipientUserId: input.to.userId,
  });

  try {
    const res = await deps.notifier.send({
      recipient: input.to.recipient,
      message: input.message,
      topic: input.topic,
      priority: input.priority,
      idempotencyKey: input.idempotencyKey,
      callbackUrl: input.callbackUrl,
      ...(input.sensitive ? { sensitive: true } : {}),
    });
    await deps.waRepo.setReminderId(record.id, res.id, coerceWaStatus(res.status));
    return true;
  } catch (e) {
    await deps.waRepo.markFailed(record.id, e instanceof Error ? e.message : String(e));
    return false;
  }
}

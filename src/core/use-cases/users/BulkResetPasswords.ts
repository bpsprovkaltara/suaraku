import { WaStatus } from "@/core/entities/enums";
import type { DomainError } from "@/core/errors";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import type { INotifier } from "@/core/services/INotifier";
import type { IPasswordHasher } from "@/core/services/IPasswordHasher";
import { ok, type Result } from "@/shared-kernel/result";
import { generateTempPassword } from "./generate-password";

export type BulkResetSummary = {
  /** Semua user aktif (selain actor). */
  total: number;
  /** User yang password-nya berhasil direset. */
  reset: number;
  /** Notifikasi WA yang berhasil di-enqueue. */
  terkirim: number;
  /** Notifikasi WA yang gagal dikirim (dicatat di WaNotification). */
  gagal: number;
  /** User aktif tanpa nomorWa — dilewati, tidak direset. */
  dilewati: number;
};

/**
 * Reset password semua user aktif (kecuali actor sendiri) secara massal,
 * lalu kirim password sementara via WhatsApp (best-effort).
 *
 * CATATAN DESAIN: Password diubah di DB *sebelum* pengiriman WA. Jika WA
 * gagal, user terkunci sementara hingga superadmin menindaklanjuti via log
 * kegagalan WaNotification atau menjalankan ulang bulk reset. Trade-off ini
 * diterima karena password harus segera tidak valid setelah reset.
 */
export class BulkResetPasswords {
  constructor(
    private readonly userRepo: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly waRepo: IWaNotificationRepository,
    private readonly notifier: INotifier,
    private readonly appPublicUrl: string,
    /** Injectable untuk pengujian deterministik. */
    private readonly genPassword: () => string = () => generateTempPassword(),
  ) {}

  async execute(actorId: string): Promise<Result<BulkResetSummary, DomainError>> {
    const allActive = await this.userRepo.list({ aktif: true });
    const candidates = allActive.filter((u) => u.id !== actorId);

    const targets = candidates.filter((u) => !!u.nomorWa && u.nomorWa.trim().length > 0);
    const dilewati = candidates.length - targets.length;
    const total = candidates.length;

    // Setiap invokasi mendapat batch ID unik sehingga idempotency key berbeda
    // antar-run (berbeda dengan notif tiket yang idempoten per tiket).
    const batchId = Date.now().toString(36);
    const callbackUrl = `${this.appPublicUrl}/api/webhooks/new-reminder`;

    let reset = 0;
    let terkirim = 0;
    let gagal = 0;

    for (const u of targets) {
      // 1. Reset password dan paksa ganti di login berikutnya.
      const plain = this.genPassword();
      const passwordHash = await this.hasher.hash(plain);
      await this.userRepo.update(u.id, { passwordHash, mustChangePassword: true });
      reset++;

      // 2. Kirim notifikasi WA — best-effort, tidak pernah throw keluar loop.
      const phone = u.nomorWa!;
      const message = this.buildMessage(u.nama, plain);
      const idempotencyKey = `suaraku:reset:${batchId}:${u.id}`;

      const rec = await this.waRepo.create({
        phone,
        message,
        idempotencyKey,
        recipientUserId: u.id,
      });

      try {
        const res = await this.notifier.send({ phone, message, idempotencyKey, callbackUrl });
        await this.waRepo.setReminderId(rec.id, res.id, coerceStatus(res.status));
        terkirim++;
      } catch (e) {
        await this.waRepo.markFailed(rec.id, e instanceof Error ? e.message : String(e));
        gagal++;
      }
    }

    return ok({ total, reset, terkirim, gagal, dilewati });
  }

  private buildMessage(nama: string, plain: string): string {
    const lines = [
      `Halo ${nama}, password akun Suaraku Anda telah direset.`,
      `Password sementara: *${plain}*`,
      "Segera login dan ganti password Anda.",
    ];
    if (this.appPublicUrl) {
      lines.push(`Login di: ${this.appPublicUrl}`);
    }
    return lines.join("\n");
  }
}

function coerceStatus(value: string): WaStatus {
  return (Object.values(WaStatus) as string[]).includes(value)
    ? (value as WaStatus)
    : WaStatus.QUEUED;
}

import { after } from "next/server";

import {
  resolveKabarkanKejadianTiket,
  resolveKirimKirimanTertunda,
} from "@/application/composition/notifikasi";
import type { KabarkanKejadianTiket } from "@/core/use-cases/notifications/KabarkanKejadianTiket";
import { logError, logWarn } from "@/infrastructure/logging/logger";

// Kirim isi outbox setelah respons terkirim, agar permintaan pengguna tidak
// menunggu Firebase atau new-reminder. Cron /api/v1/cron/notifikasi tetap
// menjadi jaring pengaman bila langkah ini terputus.
export function kirimSetelahRespons(): void {
  try {
    after(async () => {
      try {
        await resolveKirimKirimanTertunda().execute();
      } catch (e) {
        logError("Gagal mengirim outbox notifikasi", {}, e);
      }
    });
  } catch (e) {
    // Di luar konteks permintaan (mis. skrip): biarkan cron yang mengirim.
    logWarn("Pengiriman outbox ditunda ke cron", {}, e);
  }
}

// Best-effort: kegagalan menyusun notifikasi tidak menggagalkan aksi tiket.
export async function kabarkanTiket(
  kejadian: string,
  context: { ticketId: string },
  fn: (k: KabarkanKejadianTiket) => Promise<unknown>,
): Promise<void> {
  try {
    await fn(resolveKabarkanKejadianTiket());
  } catch (e) {
    logError(`Gagal menyusun notifikasi ${kejadian}`, context, e);
    return;
  }
  kirimSetelahRespons();
}

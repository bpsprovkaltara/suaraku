import type { INotificationRepository } from "@/core/repositories/INotificationRepository";
import type { IKirimanNotifikasiRepository } from "@/core/repositories/IKirimanNotifikasiRepository";
import type { RencanaNotifikasi } from "@/core/services/notifications/aturan-notifikasi";
import { WA_TOPIC } from "@/core/services/notifications/wa-delivery";

export type RingkasanTerbit = {
  notifikasi: number;
  push: number;
  wa: number;
};

const MENIT_MS = 60_000;

// Satu pintu untuk semua notifikasi: buat notifikasi di aplikasi, lalu antrekan
// kiriman push dan WA di outbox. Pengiriman nyata dilakukan KirimKirimanTertunda.
// Kunci outbox yang sudah ada dilewati, sehingga pemanggilan ulang aman.
export class TerbitkanNotifikasi {
  constructor(
    private readonly notifRepo: INotificationRepository,
    private readonly outbox: IKirimanNotifikasiRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(rencana: RencanaNotifikasi[]): Promise<RingkasanTerbit> {
    const now = this.now();
    const ringkasan: RingkasanTerbit = { notifikasi: 0, push: 0, wa: 0 };

    for (const r of rencana) {
      const notif = await this.notifRepo.create({
        judul: r.judul,
        teks: r.teks,
        userId: r.userId,
        ticketId: r.ticketId,
      });
      ringkasan.notifikasi += 1;

      if (r.push) {
        const row = await this.outbox.buat({
          kanal: "PUSH",
          kunci: `${r.kunci}:push`,
          judul: r.push.judul,
          teks: r.push.teks,
          tautan: r.tautan,
          jadwalAt: now,
          userId: r.userId,
          notificationId: notif.id,
          ticketId: r.ticketId,
        });
        if (row) ringkasan.push += 1;
      }

      if (r.wa) {
        const row = await this.outbox.buat({
          kanal: "WA",
          kunci: `${r.kunci}:wa`,
          judul: r.judul,
          teks: r.wa.teks,
          tautan: r.tautan,
          topik: WA_TOPIC.TIKET,
          mendesak: r.wa.mendesak,
          wajib: r.wa.wajib,
          syaratBelumDibaca: r.wa.tundaMenit > 0,
          jadwalAt: new Date(now.getTime() + r.wa.tundaMenit * MENIT_MS),
          userId: r.userId,
          notificationId: notif.id,
          ticketId: r.ticketId,
        });
        if (row) ringkasan.wa += 1;
      }
    }

    return ringkasan;
  }
}

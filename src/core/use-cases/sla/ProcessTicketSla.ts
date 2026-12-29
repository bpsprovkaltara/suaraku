import type { NotifEvent } from "@/core/entities/enums";
import type { User } from "@/core/entities/User";
import type { INotifier } from "@/core/ports/INotifier";
import type { DomainError } from "@/core/errors";
import type { INotificationRepository } from "@/core/repositories/INotificationRepository";
import type { ITicketSlaRepository, SlaCandidate } from "@/core/repositories/ITicketSlaRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import {
  deliverWa,
  WA_TOPIC,
  waCallbackUrl,
  waTargetFor,
} from "@/core/services/notifications/wa-delivery";
import { aksiPengingat, JAM_MS, type SlaAksi } from "@/core/services/tickets/sla-policy";
import { ok, type Result } from "@/shared-kernel/result";

export type SlaRunSummary = {
  diperiksa: number;
  mendekati: number;
  terlampaui: number;
  pengingat: number;
  notifikasi: number;
  waDiantrekan: number;
  waGagal: number;
};

/** Port keluar untuk peristiwa webhook; implementasi best-effort (tidak melempar). */
export type SlaEventPublisher = (event: NotifEvent, data: Record<string, unknown>) => Promise<unknown>;

/** Batas tiket per sekali jalan; sisanya diproses pada jalan berikutnya. */
export const SLA_BATCH = 500;

// Dijalankan terjadwal (cron). Untuk setiap tiket BARU/DIPROSES ber-SLA:
//  - sekali "mendekati tenggat" saat sisa waktu ≤ 20% jendela SLA;
//  - sekali "lewat tenggat" + webhook SLA_TERLAMPAUI;
//  - pengingat ulang tiap 24 jam selama belum selesai, paling banyak 3 kali.
// Penerima: penanggung jawab tiket; bila belum ditugaskan, semua pengguna aktif
// bidang pemilik kategori. Tiap penerima mendapat notifikasi di aplikasi dan,
// bila bisa dihubungi, WhatsApp lewat new-reminder (wa-delivery). Setiap aksi
// diklaim atomik dulu sehingga dua jalan cron yang tumpang tindih tidak
// mengirim notifikasi ganda; kunci idempotensi WA menjaga hal yang sama di
// sisi new-reminder.
export class ProcessTicketSla {
  constructor(
    private readonly slaRepo: ITicketSlaRepository,
    private readonly userRepo: IUserRepository,
    private readonly notifRepo: INotificationRepository,
    private readonly waRepo: IWaNotificationRepository,
    private readonly notifier: INotifier,
    private readonly appPublicUrl: string,
    private readonly publish: SlaEventPublisher,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(): Promise<Result<SlaRunSummary, DomainError>> {
    const now = this.now();
    const summary: SlaRunSummary = {
      diperiksa: 0,
      mendekati: 0,
      terlampaui: 0,
      pengingat: 0,
      notifikasi: 0,
      waDiantrekan: 0,
      waGagal: 0,
    };
    const callbackUrl = waCallbackUrl(this.appPublicUrl);
    const candidates = await this.slaRepo.listCandidates(SLA_BATCH);

    for (const t of candidates) {
      summary.diperiksa += 1;
      const aksi = aksiPengingat(t, now);
      if (!aksi) continue;
      if (!(await this.slaRepo.claim(t, aksi, now))) continue;

      if (aksi === "MENDEKATI") summary.mendekati += 1;
      else if (aksi === "TERLAMPAUI") summary.terlampaui += 1;
      else summary.pengingat += 1;

      const pesan = buildMessage(t, aksi, now);
      const users = await this.recipients(t);
      const waMessage = [`⏰ *${pesan.judul}*`, pesan.teks, "", `${this.ticketUrl(t.kode)}`].join("\n");
      const tahap = aksi === "PENGINGAT" ? `pengingat-${t.slaPengingatKe + 1}` : aksi.toLowerCase();
      for (const user of users) {
        await this.notifRepo.create({ ...pesan, userId: user.id, ticketId: t.id });
        summary.notifikasi += 1;

        const to = waTargetFor(user);
        if (!to) continue;
        const idempotencyKey = `suaraku:sla:${t.id}:${tahap}:${user.id}`;
        if (await this.waRepo.findByIdempotencyKey(idempotencyKey)) continue;
        const sent = await deliverWa(
          { waRepo: this.waRepo, notifier: this.notifier },
          {
            to,
            message: waMessage,
            topic: WA_TOPIC.TIKET,
            // Satu penanggung jawab: kirim segera; banyak penerima: biar new-reminder mengatur jeda.
            priority: users.length === 1 ? "urgent" : "normal",
            idempotencyKey,
            callbackUrl,
            ticketId: t.id,
          },
        );
        if (sent) summary.waDiantrekan += 1;
        else summary.waGagal += 1;
      }

      if (aksi === "TERLAMPAUI") {
        await this.publish("SLA_TERLAMPAUI", {
          ticketId: t.id,
          kode: t.kode,
          judul: t.judul,
          prioritas: t.prioritas,
          status: t.status,
          tenggatAt: t.tenggatAt.toISOString(),
          ditugaskan: t.assigneeId !== null,
        });
      }
    }

    return ok(summary);
  }

  private async recipients(t: SlaCandidate): Promise<User[]> {
    if (t.assigneeId) {
      const assignee = await this.userRepo.findById(t.assigneeId);
      if (assignee?.aktif) return [assignee];
    }
    return this.userRepo.list({ bidangId: t.bidangId, aktif: true });
  }

  private ticketUrl(kode: string): string {
    const base = this.appPublicUrl.trim().replace(/\/+$/, "");
    return base ? `${base}/tiket/${kode}` : `/tiket/${kode}`;
  }
}

function buildMessage(t: SlaCandidate, aksi: Exclude<SlaAksi, null>, now: Date) {
  if (aksi === "MENDEKATI") {
    const sisaJam = Math.max(1, Math.ceil((t.tenggatAt.getTime() - now.getTime()) / JAM_MS));
    return {
      judul: `Tenggat tiket ${t.kode} segera tiba`,
      teks: `"${t.judul}" perlu diselesaikan dalam sekitar ${sisaJam} jam lagi.`,
    };
  }
  if (aksi === "TERLAMPAUI") {
    return {
      judul: `Tiket ${t.kode} melewati tenggat`,
      teks: `"${t.judul}" belum selesai dan sudah melewati target penyelesaian. Mohon segera ditindaklanjuti.`,
    };
  }
  const hari = Math.max(1, Math.floor((now.getTime() - t.tenggatAt.getTime()) / (24 * JAM_MS)));
  return {
    judul: `Pengingat: tiket ${t.kode} masih lewat tenggat`,
    teks: `"${t.judul}" sudah ${hari} hari melewati target penyelesaian dan belum selesai.`,
  };
}

import type { NotifEvent } from "@/core/entities/enums";
import type { DomainError } from "@/core/errors";
import type { INotifikasiTiketRepository } from "@/core/repositories/INotifikasiTiketRepository";
import type { ITicketSlaRepository, SlaCandidate } from "@/core/repositories/ITicketSlaRepository";
import {
  rencanaSlaMendekati,
  rencanaSlaPengingat,
  rencanaSlaTerlampaui,
  type KonteksAturan,
  type RencanaNotifikasi,
} from "@/core/services/notifications/aturan-notifikasi";
import { aksiPengingat, JAM_MS, type SlaAksi } from "@/core/services/tickets/sla-policy";
import type { TerbitkanNotifikasi } from "@/core/use-cases/notifications/TerbitkanNotifikasi";
import { ok, type Result } from "@/shared-kernel/result";

export type SlaRunSummary = {
  diperiksa: number;
  mendekati: number;
  terlampaui: number;
  pengingat: number;
  notifikasi: number;
  push: number;
  wa: number;
};

/** Port keluar untuk peristiwa webhook; implementasi best-effort (tidak melempar). */
export type SlaEventPublisher = (event: NotifEvent, data: Record<string, unknown>) => Promise<unknown>;

/** Batas tiket per sekali jalan; sisanya diproses pada jalan berikutnya. */
export const SLA_BATCH = 500;

// Dijalankan terjadwal (cron). Untuk setiap tiket BARU/DIPROSES ber-SLA:
//  - sekali "mendekati tenggat" saat sisa waktu ≤ 20% jendela SLA (aplikasi + push);
//  - sekali "lewat tenggat" + webhook SLA_TERLAMPAUI (aplikasi + push, WA wajib
//    ke penanggung jawab dan admin bidang);
//  - pengingat ulang tiap 24 jam selama belum selesai, paling banyak 3 kali
//    (aplikasi saja).
// Penerima dan kanal diatur aturan-notifikasi.ts; pengiriman lewat outbox.
// Setiap aksi diklaim atomik dulu sehingga dua jalan cron yang tumpang tindih
// tidak mengirim notifikasi ganda; kunci outbox menjaga hal yang sama.
export class ProcessTicketSla {
  constructor(
    private readonly slaRepo: ITicketSlaRepository,
    private readonly tiketRepo: INotifikasiTiketRepository,
    private readonly terbitkan: TerbitkanNotifikasi,
    private readonly ctx: KonteksAturan,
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
      push: 0,
      wa: 0,
    };
    const candidates = await this.slaRepo.listCandidates(SLA_BATCH);

    for (const t of candidates) {
      summary.diperiksa += 1;
      const aksi = aksiPengingat(t, now);
      if (!aksi) continue;
      if (!(await this.slaRepo.claim(t, aksi, now))) continue;

      if (aksi === "MENDEKATI") summary.mendekati += 1;
      else if (aksi === "TERLAMPAUI") summary.terlampaui += 1;
      else summary.pengingat += 1;

      const petugas = await this.tiketRepo.petugasBidang(t.bidangId);
      const hasil = await this.terbitkan.execute(this.rencana(t, aksi, petugas, now));
      summary.notifikasi += hasil.notifikasi;
      summary.push += hasil.push;
      summary.wa += hasil.wa;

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

  private rencana(
    t: SlaCandidate,
    aksi: Exclude<SlaAksi, null>,
    petugas: Awaited<ReturnType<INotifikasiTiketRepository["petugasBidang"]>>,
    now: Date,
  ): RencanaNotifikasi[] {
    if (aksi === "MENDEKATI") {
      const sisaJam = Math.max(1, Math.ceil((t.tenggatAt.getTime() - now.getTime()) / JAM_MS));
      return rencanaSlaMendekati(t, petugas, sisaJam);
    }
    if (aksi === "TERLAMPAUI") return rencanaSlaTerlampaui(this.ctx, t, petugas);
    const hari = Math.max(1, Math.floor((now.getTime() - t.tenggatAt.getTime()) / (24 * JAM_MS)));
    return rencanaSlaPengingat(t, petugas, t.slaPengingatKe + 1, hari);
  }
}

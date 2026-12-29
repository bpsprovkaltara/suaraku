import type { DomainError } from "@/core/errors";
import type { INotifier } from "@/core/ports/INotifier";
import type { IPushSender } from "@/core/ports/IPushSender";
import type { INotificationRepository } from "@/core/repositories/INotificationRepository";
import type { IKirimanNotifikasiRepository, Kiriman } from "@/core/repositories/IKirimanNotifikasiRepository";
import type { IPerangkatPushRepository } from "@/core/repositories/IPerangkatPushRepository";
import type { IPreferensiNotifikasiRepository } from "@/core/repositories/IPreferensiNotifikasiRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import { deliverWa, WA_TOPIC, waCallbackUrl, waTargetFor } from "@/core/services/notifications/wa-delivery";
import { ok, type Result } from "@/shared-kernel/result";

export type RingkasanKirim = {
  diproses: number;
  terkirim: number;
  gagal: number;
  dilewati: number;
  dijadwalUlang: number;
};

/** Batas baris per sekali jalan; sisanya diambil jalan berikutnya. */
export const BATAS_KIRIM = 100;
/** Push yang gagal sementara dicoba ulang sampai batas ini. */
export const MAKS_PERCOBAAN_PUSH = 3;

type Hasil =
  | { status: "TERKIRIM" | "GAGAL" | "DILEWATI"; alasan: string | null }
  | { status: "ULANG"; alasan: string };

// Pengirim outbox notifikasi. Dipanggil segera setelah kejadian (lewat `after`)
// dan oleh cron tiap menit. Baris diklaim atomik sehingga pemanggilan yang
// tumpang tindih tidak mengirim dua kali.
export class KirimKirimanTertunda {
  constructor(
    private readonly outbox: IKirimanNotifikasiRepository,
    private readonly notifRepo: INotificationRepository,
    private readonly perangkatRepo: IPerangkatPushRepository,
    private readonly preferensiRepo: IPreferensiNotifikasiRepository,
    private readonly userRepo: IUserRepository,
    private readonly waRepo: IWaNotificationRepository,
    private readonly pushSender: IPushSender,
    private readonly notifier: INotifier,
    private readonly appPublicUrl: string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(): Promise<Result<RingkasanKirim, DomainError>> {
    const now = this.now();
    const ringkasan: RingkasanKirim = { diproses: 0, terkirim: 0, gagal: 0, dilewati: 0, dijadwalUlang: 0 };
    const baris = await this.outbox.klaimJatuhTempo(now, BATAS_KIRIM);

    for (const k of baris) {
      ringkasan.diproses += 1;
      const hasil = await this.proses(k);
      if (hasil.status === "ULANG") {
        const jeda = 2 ** k.percobaan * 60_000;
        await this.outbox.jadwalUlang(k.id, new Date(now.getTime() + jeda), hasil.alasan);
        ringkasan.dijadwalUlang += 1;
        continue;
      }
      await this.outbox.selesai(k.id, hasil.status, hasil.alasan, now);
      if (hasil.status === "TERKIRIM") ringkasan.terkirim += 1;
      else if (hasil.status === "GAGAL") ringkasan.gagal += 1;
      else ringkasan.dilewati += 1;
    }

    return ok(ringkasan);
  }

  private async proses(k: Kiriman): Promise<Hasil> {
    if (k.syaratBelumDibaca && k.notificationId) {
      const notif = await this.notifRepo.findById(k.notificationId);
      if (!notif || notif.dibaca) return { status: "DILEWATI", alasan: "sudah_dibaca" };
    }
    return k.kanal === "PUSH" ? this.kirimPush(k) : this.kirimWa(k);
  }

  private async kirimPush(k: Kiriman): Promise<Hasil> {
    if (!this.pushSender.aktif()) return { status: "DILEWATI", alasan: "push_belum_diatur" };
    const perangkat = await this.perangkatRepo.listByUser(k.userId);
    if (perangkat.length === 0) return { status: "DILEWATI", alasan: "tanpa_perangkat" };

    let berhasil = 0;
    let sementara: string | null = null;
    for (const p of perangkat) {
      const res = await this.pushSender.kirim({
        fid: p.fid,
        judul: k.judul,
        teks: k.teks,
        tautan: k.tautan,
        notificationId: k.notificationId,
      });
      if (res.ok) berhasil += 1;
      else if (res.tidakTerdaftar) await this.perangkatRepo.hapus(p.fid);
      else sementara = res.kode;
    }

    if (berhasil > 0) return { status: "TERKIRIM", alasan: null };
    if (!sementara) return { status: "DILEWATI", alasan: "perangkat_tidak_terdaftar" };
    if (k.percobaan + 1 < MAKS_PERCOBAAN_PUSH) return { status: "ULANG", alasan: sementara };
    return { status: "GAGAL", alasan: sementara };
  }

  private async kirimWa(k: Kiriman): Promise<Hasil> {
    const user = await this.userRepo.findById(k.userId);
    if (!user || !user.aktif) return { status: "DILEWATI", alasan: "pengguna_nonaktif" };
    if (!k.wajib) {
      const pref = await this.preferensiRepo.ambil(k.userId);
      if (pref?.waDimatikan) return { status: "DILEWATI", alasan: "wa_dimatikan" };
    }
    const to = waTargetFor(user);
    if (!to) return { status: "DILEWATI", alasan: "tanpa_nomor_wa" };

    // Satu percobaan: kegagalan tercatat di WaNotification dan bisa dikirim
    // ulang dari halaman pemantauan WA. Baris yang diklaim ulang setelah
    // pengirim berhenti di tengah jalan tidak membuat pesan kedua.
    const idempotencyKey = `suaraku:notif:${k.kunci}`;
    if (await this.waRepo.findByIdempotencyKey(idempotencyKey)) {
      return { status: "TERKIRIM", alasan: "sudah_diantrekan" };
    }
    const sent = await deliverWa(
      { waRepo: this.waRepo, notifier: this.notifier },
      {
        to,
        message: k.teks,
        topic: k.topik ?? WA_TOPIC.TIKET,
        priority: k.mendesak ? "urgent" : "normal",
        idempotencyKey,
        callbackUrl: waCallbackUrl(this.appPublicUrl),
        ticketId: k.ticketId,
      },
    );
    return sent ? { status: "TERKIRIM", alasan: null } : { status: "GAGAL", alasan: "wa_gagal_diantrekan" };
  }
}

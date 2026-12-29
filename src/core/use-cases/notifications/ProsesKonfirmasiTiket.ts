import type { DomainError } from "@/core/errors";
import type { INotifikasiTiketRepository } from "@/core/repositories/INotifikasiTiketRepository";
import {
  HARI_PENGINGAT_KONFIRMASI,
  HARI_TUTUP_OTOMATIS,
  rencanaDitutupOtomatis,
  rencanaPengingatKonfirmasi,
  type KonteksAturan,
} from "@/core/services/notifications/aturan-notifikasi";
import { ok, type Result } from "@/shared-kernel/result";
import type { TerbitkanNotifikasi } from "./TerbitkanNotifikasi";

export type RingkasanKonfirmasi = {
  diperiksa: number;
  diingatkan: number;
  ditutup: number;
};

const HARI_MS = 24 * 60 * 60 * 1000;
export const BATAS_KONFIRMASI = 200;
export const TEKS_TUTUP_OTOMATIS = `Ditutup otomatis karena pelapor tidak mengonfirmasi dalam ${HARI_TUTUP_OTOMATIS} hari.`;

// Tiket SELESAI yang belum dikonfirmasi pelapor: pengingat sekali di hari ke-3,
// lalu ditutup otomatis (tanpa penilaian) di hari ke-7. Hari dihitung dari
// `diselesaikanAt`; tiket lama tanpa nilai itu tidak disentuh.
export class ProsesKonfirmasiTiket {
  constructor(
    private readonly repo: INotifikasiTiketRepository,
    private readonly terbitkan: TerbitkanNotifikasi,
    private readonly ctx: KonteksAturan,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(): Promise<Result<RingkasanKonfirmasi, DomainError>> {
    const now = this.now();
    const ringkasan: RingkasanKonfirmasi = { diperiksa: 0, diingatkan: 0, ditutup: 0 };
    const batasIngat = new Date(now.getTime() - HARI_PENGINGAT_KONFIRMASI * HARI_MS);
    const batasTutup = now.getTime() - HARI_TUTUP_OTOMATIS * HARI_MS;

    for (const tiket of await this.repo.menungguKonfirmasi(batasIngat, BATAS_KONFIRMASI)) {
      ringkasan.diperiksa += 1;

      if (tiket.diselesaikanAt.getTime() <= batasTutup) {
        // Ambil konteks sebelum ditutup agar penanggung jawab ikut dikabari.
        const t = await this.repo.konteks(tiket.id);
        if (!(await this.repo.tutupOtomatis(tiket.id, TEKS_TUTUP_OTOMATIS, now))) continue;
        ringkasan.ditutup += 1;
        if (t) await this.terbitkan.execute(rencanaDitutupOtomatis(t));
        continue;
      }

      if (tiket.pengingatKonfirmasiAt) continue;
      if (!(await this.repo.klaimPengingatKonfirmasi(tiket.id, now))) continue;
      const t = await this.repo.konteks(tiket.id);
      if (!t) continue;
      ringkasan.diingatkan += 1;
      await this.terbitkan.execute(rencanaPengingatKonfirmasi(this.ctx, t));
    }

    return ok(ringkasan);
  }
}

import type { INotifikasiTiketRepository } from "@/core/repositories/INotifikasiTiketRepository";
import {
  rencanaBalasan,
  rencanaDitugaskan,
  rencanaDitutup,
  rencanaStatus,
  rencanaTiketBaru,
  type KonteksAturan,
  type RencanaNotifikasi,
  type StatusDikabarkan,
} from "@/core/services/notifications/aturan-notifikasi";
import type { RingkasanTerbit, TerbitkanNotifikasi } from "./TerbitkanNotifikasi";

const KOSONG: RingkasanTerbit = { notifikasi: 0, push: 0, wa: 0 };

// Menerjemahkan kejadian tiket menjadi notifikasi lewat aturan-notifikasi.
// Tiket yang tidak ditemukan tidak menghasilkan apa-apa.
export class KabarkanKejadianTiket {
  constructor(
    private readonly repo: INotifikasiTiketRepository,
    private readonly terbitkan: TerbitkanNotifikasi,
    private readonly ctx: KonteksAturan,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async tiketBaru(ticketId: string): Promise<RingkasanTerbit> {
    const t = await this.repo.konteks(ticketId);
    if (!t) return KOSONG;
    return this.terbit(rencanaTiketBaru(this.ctx, t, await this.repo.petugasBidang(t.bidangId)));
  }

  async ditugaskan(ticketId: string, picId: string): Promise<RingkasanTerbit> {
    const t = await this.repo.konteks(ticketId);
    if (!t) return KOSONG;
    return this.terbit(rencanaDitugaskan(this.ctx, t, picId));
  }

  async statusBerubah(ticketId: string, status: StatusDikabarkan): Promise<RingkasanTerbit> {
    const t = await this.repo.konteks(ticketId);
    if (!t) return KOSONG;
    return this.terbit(rencanaStatus(this.ctx, t, status, this.now().getTime()));
  }

  async balasan(ticketId: string, eventId: string, penulisId: string): Promise<RingkasanTerbit> {
    const t = await this.repo.konteks(ticketId);
    if (!t) return KOSONG;
    return this.terbit(rencanaBalasan(this.ctx, t, eventId, penulisId, await this.repo.petugasBidang(t.bidangId)));
  }

  async ditutup(ticketId: string, rating: number): Promise<RingkasanTerbit> {
    const t = await this.repo.konteks(ticketId);
    if (!t) return KOSONG;
    return this.terbit(rencanaDitutup(t, rating, await this.repo.petugasBidang(t.bidangId)));
  }

  private terbit(rencana: RencanaNotifikasi[]): Promise<RingkasanTerbit> {
    return rencana.length === 0 ? Promise.resolve(KOSONG) : this.terbitkan.execute(rencana);
  }
}

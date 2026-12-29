import { Notification } from "@/core/entities/Notification";
import type { CreateNotificationDTO, INotificationRepository } from "@/core/repositories/INotificationRepository";
import type {
  BuatKirimanDTO,
  IKirimanNotifikasiRepository,
  Kiriman,
} from "@/core/repositories/IKirimanNotifikasiRepository";
import type {
  INotifikasiTiketRepository,
  KonteksNotifTiket,
  PetugasBidang,
  TiketMenungguKonfirmasi,
} from "@/core/repositories/INotifikasiTiketRepository";
import { TerbitkanNotifikasi } from "@/core/use-cases/notifications/TerbitkanNotifikasi";

export function konteksTiket(overrides: Partial<KonteksNotifTiket> = {}): KonteksNotifTiket {
  return {
    id: "t-1",
    kode: "TKT-2026-0001",
    judul: "Cuti sakit belum tercatat",
    prioritas: "TINGGI",
    status: "BARU",
    kategoriLabel: "Cuti & Kepegawaian",
    bidangId: "b-1",
    pelaporId: "pelapor",
    assigneeId: null,
    assigneeNama: null,
    ...overrides,
  };
}

export const PETUGAS: PetugasBidang[] = [
  { id: "admin-1", admin: true },
  { id: "pegawai-1", admin: false },
  { id: "pegawai-2", admin: false },
];

export class FakeNotifRepo {
  created: (CreateNotificationDTO & { id: string })[] = [];
  dibaca = new Set<string>();
  repo = {
    create: async (data: CreateNotificationDTO) => {
      const id = `n-${this.created.length + 1}`;
      this.created.push({ ...data, id });
      return Notification.create({
        id,
        judul: data.judul,
        teks: data.teks,
        dibaca: false,
        userId: data.userId,
        ticketId: data.ticketId ?? null,
        createdAt: new Date(),
      });
    },
    findById: async (id: string) => {
      const row = this.created.find((n) => n.id === id);
      if (!row) return null;
      return Notification.create({
        id,
        judul: row.judul,
        teks: row.teks,
        dibaca: this.dibaca.has(id),
        userId: row.userId,
        ticketId: row.ticketId ?? null,
        createdAt: new Date(),
      });
    },
  } as unknown as INotificationRepository;
}

export class FakeOutbox implements IKirimanNotifikasiRepository {
  rows: (Kiriman & { jadwalAt: Date; status: string; alasan: string | null })[] = [];
  async buat(data: BuatKirimanDTO): Promise<{ id: string } | null> {
    if (this.rows.some((r) => r.kunci === data.kunci)) return null;
    const id = `k-${this.rows.length + 1}`;
    this.rows.push({
      id,
      kanal: data.kanal,
      kunci: data.kunci,
      judul: data.judul,
      teks: data.teks,
      tautan: data.tautan,
      topik: data.topik ?? null,
      mendesak: data.mendesak ?? false,
      wajib: data.wajib ?? false,
      syaratBelumDibaca: data.syaratBelumDibaca ?? false,
      percobaan: 0,
      userId: data.userId,
      notificationId: data.notificationId ?? null,
      ticketId: data.ticketId ?? null,
      jadwalAt: data.jadwalAt,
      status: "MENUNGGU",
      alasan: null,
    });
    return { id };
  }
  async klaimJatuhTempo(now: Date, limit: number): Promise<Kiriman[]> {
    const due = this.rows.filter((r) => r.status === "MENUNGGU" && r.jadwalAt <= now).slice(0, limit);
    for (const r of due) r.status = "MENGIRIM";
    return due.map((r) => ({ ...r }));
  }
  async selesai(id: string, status: "TERKIRIM" | "GAGAL" | "DILEWATI", alasan: string | null): Promise<void> {
    const r = this.rows.find((x) => x.id === id)!;
    r.status = status;
    r.alasan = alasan;
    r.percobaan += 1;
  }
  async jadwalUlang(id: string, jadwalAt: Date, alasan: string): Promise<void> {
    const r = this.rows.find((x) => x.id === id)!;
    r.status = "MENUNGGU";
    r.jadwalAt = jadwalAt;
    r.alasan = alasan;
    r.percobaan += 1;
  }
}

export class FakeTiketRepo implements INotifikasiTiketRepository {
  tiket = new Map<string, KonteksNotifTiket>();
  petugas: PetugasBidang[] = PETUGAS;
  menunggu: TiketMenungguKonfirmasi[] = [];
  diingatkan: string[] = [];
  ditutup: string[] = [];
  tolakKlaim = new Set<string>();
  constructor(...items: KonteksNotifTiket[]) {
    for (const t of items) this.tiket.set(t.id, t);
  }
  async konteks(id: string) {
    return this.tiket.get(id) ?? null;
  }
  async petugasBidang() {
    return this.petugas;
  }
  async menungguKonfirmasi() {
    return this.menunggu;
  }
  async klaimPengingatKonfirmasi(id: string) {
    if (this.tolakKlaim.has(id)) return false;
    this.diingatkan.push(id);
    return true;
  }
  async tutupOtomatis(id: string) {
    if (this.tolakKlaim.has(id)) return false;
    this.ditutup.push(id);
    return true;
  }
}

export function pipaTerbit(now: Date = new Date("2026-12-29T08:00:00.000Z")) {
  const notif = new FakeNotifRepo();
  const outbox = new FakeOutbox();
  const terbitkan = new TerbitkanNotifikasi(notif.repo, outbox, () => now);
  return { notif, outbox, terbitkan };
}

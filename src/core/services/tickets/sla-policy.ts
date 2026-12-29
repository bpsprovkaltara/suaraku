import type { TicketStatus } from "@/core/entities/enums";

// Aturan SLA tiket — fungsi murni tanpa I/O, dipakai use case, repositori
// (read model) dan UI. Satuan SLA adalah jam kalender sejak tiket dibuat;
// jam berhenti selama tiket TERTUNDA (menunggu informasi pelapor).

export const JAM_MS = 60 * 60 * 1000;

/** Batas atas target SLA per kategori: 90 hari. */
export const SLA_JAM_MAKS = 24 * 90;

/** Sisa waktu ≤ 20% dari jendela SLA → "mendekati tenggat". */
export const AMBANG_MENDEKATI = 0.2;

/** Pengingat ulang setelah lewat tenggat: tiap 24 jam, paling banyak 3 kali. */
export const JEDA_PENGINGAT_MS = 24 * JAM_MS;
export const PENGINGAT_MAKS = 3;

/** Status yang jam SLA-nya berjalan. TERTUNDA dijeda, SELESAI/DITUTUP berhenti. */
export const STATUS_SLA_BERJALAN: readonly TicketStatus[] = ["BARU", "DIPROSES"];

export type SlaStatus =
  | "AMAN"
  | "MENDEKATI"
  | "TERLAMPAUI"
  | "DIJEDA"
  | "TERPENUHI"
  | "TERLAMBAT";

/** Snapshot SLA satu tiket; null bila kategorinya tanpa SLA saat tiket dibuat. */
export type TicketSla = {
  mulaiAt: Date;
  tenggatAt: Date;
  tertundaSejak: Date | null;
  diselesaikanAt: Date | null;
};

export function hitungTenggat(createdAt: Date, slaJam: number | null): Date | null {
  if (slaJam === null || !Number.isInteger(slaJam) || slaJam <= 0) return null;
  return new Date(createdAt.getTime() + slaJam * JAM_MS);
}

export function statusSla(status: TicketStatus, sla: TicketSla, now: Date): SlaStatus {
  if (sla.diselesaikanAt && (status === "SELESAI" || status === "DITUTUP")) {
    return sla.diselesaikanAt.getTime() <= sla.tenggatAt.getTime() ? "TERPENUHI" : "TERLAMBAT";
  }
  // Data lama tanpa diselesaikanAt: tidak bisa dinilai, anggap jam sudah berhenti.
  if (status === "SELESAI" || status === "DITUTUP") return "TERPENUHI";

  const sisa = sisaMs(status, sla, now);
  if (sisa < 0) return "TERLAMPAUI";
  if (status === "TERTUNDA") return "DIJEDA";
  return sisa <= jendelaMs(sla) * AMBANG_MENDEKATI ? "MENDEKATI" : "AMAN";
}

/** Sisa waktu (ms) menuju tenggat; negatif bila sudah lewat. Dijeda saat TERTUNDA. */
export function sisaMs(status: TicketStatus, sla: TicketSla, now: Date): number {
  const acuan = status === "TERTUNDA" && sla.tertundaSejak ? sla.tertundaSejak : now;
  return sla.tenggatAt.getTime() - acuan.getTime();
}

function jendelaMs(sla: TicketSla): number {
  return Math.max(JAM_MS, sla.tenggatAt.getTime() - sla.mulaiAt.getTime());
}

export type SlaPatch = {
  tenggatAt?: Date;
  tertundaSejak?: Date | null;
  diselesaikanAt?: Date;
};

/**
 * Perubahan kolom SLA yang menyertai transisi status:
 *  - masuk TERTUNDA → catat awal jeda;
 *  - keluar TERTUNDA → geser tenggat sepanjang jeda, hapus penanda jeda;
 *  - pertama kali SELESAI → catat waktu penyelesaian.
 */
export function slaSaatStatusBerubah(
  current: {
    status: TicketStatus;
    tenggatAt: Date | null;
    tertundaSejak: Date | null;
    diselesaikanAt: Date | null;
  },
  next: TicketStatus,
  now: Date,
): SlaPatch {
  const patch: SlaPatch = {};
  if (next === "TERTUNDA" && current.status !== "TERTUNDA") {
    patch.tertundaSejak = now;
  }
  if (current.status === "TERTUNDA" && next !== "TERTUNDA") {
    if (current.tenggatAt && current.tertundaSejak) {
      const jeda = Math.max(0, now.getTime() - current.tertundaSejak.getTime());
      patch.tenggatAt = new Date(current.tenggatAt.getTime() + jeda);
    }
    patch.tertundaSejak = null;
  }
  if (next === "SELESAI" && !current.diselesaikanAt) {
    patch.diselesaikanAt = now;
  }
  return patch;
}

export type SlaAksi = "MENDEKATI" | "TERLAMPAUI" | "PENGINGAT" | null;

/** Langkah pengingat berikutnya untuk tiket terbuka, atau null bila tidak ada. */
export function aksiPengingat(
  t: {
    status: TicketStatus;
    mulaiAt: Date;
    tenggatAt: Date;
    slaMendekatiAt: Date | null;
    slaTerlampauiAt: Date | null;
    slaPengingatKe: number;
    slaPengingatAt: Date | null;
  },
  now: Date,
): SlaAksi {
  if (!STATUS_SLA_BERJALAN.includes(t.status)) return null;
  const sisa = t.tenggatAt.getTime() - now.getTime();

  if (sisa < 0) {
    if (!t.slaTerlampauiAt) return "TERLAMPAUI";
    const terakhir = (t.slaPengingatAt ?? t.slaTerlampauiAt).getTime();
    if (t.slaPengingatKe < PENGINGAT_MAKS && now.getTime() - terakhir >= JEDA_PENGINGAT_MS) {
      return "PENGINGAT";
    }
    return null;
  }

  const jendela = Math.max(JAM_MS, t.tenggatAt.getTime() - t.mulaiAt.getTime());
  if (!t.slaMendekatiAt && sisa <= jendela * AMBANG_MENDEKATI) return "MENDEKATI";
  return null;
}

/** "36 jam" → "1 hari 12 jam"; dipakai UI dan teks notifikasi. */
export function labelDurasiJam(jam: number): string {
  if (jam < 24) return `${jam} jam`;
  const hari = Math.floor(jam / 24);
  const sisaJam = jam % 24;
  return sisaJam ? `${hari} hari ${sisaJam} jam` : `${hari} hari`;
}

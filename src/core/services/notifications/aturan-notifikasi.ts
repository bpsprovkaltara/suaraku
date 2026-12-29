import type { Priority } from "@/core/entities/enums";
import type { KonteksNotifTiket, PetugasBidang } from "@/core/repositories/INotifikasiTiketRepository";

// Aturan notifikasi tiket: siapa menerima apa, lewat kanal mana.
//
// - Notifikasi di aplikasi selalu dibuat, untuk setiap penerima.
// - Push (Firebase) untuk kabar yang perlu diketahui segera.
// - WA hanya untuk hal yang menunggu tindakan penerima. Isinya kode, kategori,
//   status dan tautan, tanpa judul tiket, karena teks WA tersimpan di
//   new-reminder dan judul bisa memuat hal pribadi (mis. kategori kepegawaian).
// - Push juga tanpa judul: isinya melewati server Google.
// - WA balasan baru dikirim bila notifikasinya belum dibaca setelah 60 menit.
// - `wajib` = tetap dikirim walau penerima mematikan WA: tugas baru dan SLA.

export const TUNDA_WA_BALASAN_MENIT = 60;
export const HARI_PENGINGAT_KONFIRMASI = 3;
export const HARI_TUTUP_OTOMATIS = 7;

export type RencanaWa = {
  teks: string;
  wajib: boolean;
  mendesak: boolean;
  // > 0: dikirim setelah jeda, dan batal bila notifikasi sudah dibaca.
  tundaMenit: number;
};

export type RencanaNotifikasi = {
  userId: string;
  // Unik per kejadian per penerima; dipakai sebagai kunci outbox.
  kunci: string;
  ticketId: string | null;
  // Notifikasi di aplikasi (boleh memuat judul tiket).
  judul: string;
  teks: string;
  // Path relatif yang dibuka dari push dan WA.
  tautan: string;
  push: { judul: string; teks: string } | null;
  wa: RencanaWa | null;
};

export type KonteksAturan = {
  // Base URL publik suaraku untuk tautan di WA. Kosong = tautan relatif.
  baseUrl: string;
};

export const tautanPelapor = (kode: string) => `/m/tiket/${kode}`;
export const tautanPetugas = (kode: string) => `/tiket/${kode}`;

export function urlPenuh(baseUrl: string, tautan: string): string {
  const base = baseUrl.trim().replace(/\/+$/, "");
  return base ? `${base}${tautan}` : tautan;
}

const LABEL_PRIORITAS: Record<Priority, string> = {
  RENDAH: "Rendah",
  SEDANG: "Sedang",
  TINGGI: "Tinggi",
  KRITIS: "Kritis",
};

function waTeks(ctx: KonteksAturan, tautan: string, baris: string[]): string {
  return [...baris, "", urlPenuh(ctx.baseUrl, tautan)].join("\n");
}

function unik<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)));
}

// ── Tiket baru ──────────────────────────────────────────────────────────────
// Semua petugas bidang: aplikasi + push. Admin bidang: juga WA.
export function rencanaTiketBaru(
  ctx: KonteksAturan,
  t: KonteksNotifTiket,
  petugas: PetugasBidang[],
): RencanaNotifikasi[] {
  const tautan = tautanPetugas(t.kode);
  return unik(petugas)
    .filter((p) => p.id !== t.pelaporId)
    .map((p) => ({
      userId: p.id,
      kunci: `tiket:${t.id}:baru:${p.id}`,
      ticketId: t.id,
      judul: `Tiket baru: ${t.kode}`,
      teks: `"${t.judul}" masuk ke kotak masuk bidang Anda. Prioritas ${LABEL_PRIORITAS[t.prioritas]}.`,
      tautan,
      push: {
        judul: `Tiket baru ${t.kode}`,
        teks: `${t.kategoriLabel} · Prioritas ${LABEL_PRIORITAS[t.prioritas]}`,
      },
      wa: p.admin
        ? {
            teks: waTeks(ctx, tautan, [
              `🎫 *Tiket baru* ${t.kode}`,
              `Kategori: ${t.kategoriLabel} · Prioritas: ${LABEL_PRIORITAS[t.prioritas]}`,
              "Mohon tinjau dan tindak lanjuti:",
            ]),
            wajib: false,
            mendesak: false,
            tundaMenit: 0,
          }
        : null,
    }));
}

// ── Ditugaskan ──────────────────────────────────────────────────────────────
// Pelapor: aplikasi + push. Penanggung jawab baru: aplikasi + push + WA (wajib).
export function rencanaDitugaskan(ctx: KonteksAturan, t: KonteksNotifTiket, picId: string): RencanaNotifikasi[] {
  const nama = t.assigneeNama ?? "petugas";
  const hasil: RencanaNotifikasi[] = [];
  if (t.pelaporId !== picId) {
    hasil.push({
      userId: t.pelaporId,
      kunci: `tiket:${t.id}:ditugaskan:${picId}:pelapor`,
      ticketId: t.id,
      judul: `Tiket ${t.kode} ditugaskan`,
      teks: `Laporan Anda "${t.judul}" ditugaskan ke ${nama}.`,
      tautan: tautanPelapor(t.kode),
      push: { judul: `Tiket ${t.kode} ditugaskan`, teks: `Ditangani oleh ${nama}.` },
      wa: null,
    });
  }
  const tautan = tautanPetugas(t.kode);
  hasil.push({
    userId: picId,
    kunci: `tiket:${t.id}:ditugaskan:${picId}:pic`,
    ticketId: t.id,
    judul: `Penugasan tiket ${t.kode}`,
    teks: `Anda ditugaskan menangani "${t.judul}".`,
    tautan,
    push: { judul: `Tugas baru: ${t.kode}`, teks: `${t.kategoriLabel} · Prioritas ${LABEL_PRIORITAS[t.prioritas]}` },
    wa: {
      teks: waTeks(ctx, tautan, [
        `📌 *Tugas baru* ${t.kode}`,
        `Kategori: ${t.kategoriLabel} · Prioritas: ${LABEL_PRIORITAS[t.prioritas]}`,
        "Anda ditugaskan menangani tiket ini:",
      ]),
      wajib: true,
      mendesak: true,
      tundaMenit: 0,
    },
  });
  return hasil;
}

// ── Perubahan status (ke pelapor) ──────────────────────────────────────────
// Diproses dan Tertunda: aplikasi + push. Selesai: juga WA, karena pelapor
// perlu mengonfirmasi dan memberi penilaian.
export type StatusDikabarkan = "DIPROSES" | "TERTUNDA" | "SELESAI";

export function rencanaStatus(
  ctx: KonteksAturan,
  t: KonteksNotifTiket,
  status: StatusDikabarkan,
  stempel: number,
): RencanaNotifikasi[] {
  const tautan = tautanPelapor(t.kode);
  const dasar = {
    userId: t.pelaporId,
    kunci: `tiket:${t.id}:status:${status}:${stempel}`,
    ticketId: t.id,
    tautan,
  };
  switch (status) {
    case "DIPROSES":
      return [
        {
          ...dasar,
          judul: `Tiket ${t.kode} sedang diproses`,
          teks: `Petugas sedang menangani "${t.judul}".`,
          push: { judul: `Tiket ${t.kode} diproses`, teks: "Petugas sedang menangani laporan Anda." },
          wa: null,
        },
      ];
    case "TERTUNDA":
      return [
        {
          ...dasar,
          judul: `Tiket ${t.kode} tertunda`,
          teks: `Penanganan "${t.judul}" ditunda sementara. Lihat balasan petugas untuk alasannya.`,
          push: { judul: `Tiket ${t.kode} tertunda`, teks: "Penanganan ditunda sementara. Buka untuk melihat alasannya." },
          wa: null,
        },
      ];
    case "SELESAI":
      return [
        {
          ...dasar,
          judul: `Tiket ${t.kode} selesai`,
          teks: `"${t.judul}" telah diselesaikan. Mohon konfirmasi dan beri penilaian.`,
          push: { judul: `Tiket ${t.kode} selesai`, teks: "Mohon konfirmasi dan beri penilaian." },
          wa: {
            teks: waTeks(ctx, tautan, [
              `🎉 Tiket *${t.kode}* (${t.kategoriLabel}) selesai ditangani.`,
              "Mohon konfirmasi dan beri penilaian:",
            ]),
            wajib: false,
            mendesak: true,
            tundaMenit: 0,
          },
        },
      ];
  }
}

// ── Balasan ─────────────────────────────────────────────────────────────────
// Balasan pelapor → penanggung jawab (bila belum ada: admin bidang).
// Balasan petugas → pelapor. Push segera; WA bila belum dibaca setelah 60 menit.
export function rencanaBalasan(
  ctx: KonteksAturan,
  t: KonteksNotifTiket,
  eventId: string,
  penulisId: string,
  petugas: PetugasBidang[],
): RencanaNotifikasi[] {
  const dariPelapor = penulisId === t.pelaporId;
  const penerima = dariPelapor
    ? t.assigneeId
      ? [t.assigneeId]
      : unik(petugas.filter((p) => p.admin)).map((p) => p.id)
    : [t.pelaporId];

  return penerima
    .filter((id) => id !== penulisId)
    .map((userId) => {
      const tautan = dariPelapor ? tautanPetugas(t.kode) : tautanPelapor(t.kode);
      const siapa = dariPelapor ? "Pelapor" : "Petugas";
      return {
        userId,
        kunci: `tiket:${t.id}:balasan:${eventId}:${userId}`,
        ticketId: t.id,
        judul: `${siapa} membalas tiket ${t.kode}`,
        teks: `Ada balasan baru pada "${t.judul}".`,
        tautan,
        push: { judul: `Balasan baru di ${t.kode}`, teks: `${siapa} membalas. Buka untuk membaca.` },
        wa: {
          teks: waTeks(ctx, tautan, [
            `💬 Ada balasan ${siapa.toLowerCase()} yang belum dibaca di tiket *${t.kode}*.`,
            "Buka untuk membaca dan membalas:",
          ]),
          wajib: false,
          mendesak: true,
          tundaMenit: TUNDA_WA_BALASAN_MENIT,
        },
      };
    });
}

// ── Ditutup pelapor ─────────────────────────────────────────────────────────
// Penanggung jawab: aplikasi. Rating 1–2: push ke admin bidang.
export function rencanaDitutup(
  t: KonteksNotifTiket,
  rating: number,
  petugas: PetugasBidang[],
): RencanaNotifikasi[] {
  const tautan = tautanPetugas(t.kode);
  const hasil: RencanaNotifikasi[] = [];
  if (t.assigneeId) {
    hasil.push({
      userId: t.assigneeId,
      kunci: `tiket:${t.id}:ditutup:${t.assigneeId}`,
      ticketId: t.id,
      judul: `Tiket ${t.kode} ditutup pelapor`,
      teks: `"${t.judul}" dikonfirmasi selesai dengan penilaian ${rating} dari 5.`,
      tautan,
      push: null,
      wa: null,
    });
  }
  if (rating <= 2) {
    for (const admin of unik(petugas.filter((p) => p.admin))) {
      if (admin.id === t.assigneeId) continue;
      hasil.push({
        userId: admin.id,
        kunci: `tiket:${t.id}:rating-rendah:${admin.id}`,
        ticketId: t.id,
        judul: `Penilaian rendah untuk ${t.kode}`,
        teks: `"${t.judul}" ditutup dengan penilaian ${rating} dari 5.`,
        tautan,
        push: { judul: `Penilaian rendah: ${t.kode}`, teks: `Pelapor memberi ${rating} dari 5.` },
        wa: null,
      });
    }
    // Penanggung jawab yang juga admin tetap dapat push.
    const pic = hasil.find((r) => r.userId === t.assigneeId);
    if (pic && petugas.some((p) => p.admin && p.id === t.assigneeId)) {
      pic.push = { judul: `Penilaian rendah: ${t.kode}`, teks: `Pelapor memberi ${rating} dari 5.` };
    }
  }
  return hasil;
}

// ── Menunggu konfirmasi pelapor ─────────────────────────────────────────────
export function rencanaPengingatKonfirmasi(ctx: KonteksAturan, t: KonteksNotifTiket): RencanaNotifikasi[] {
  const tautan = tautanPelapor(t.kode);
  return [
    {
      userId: t.pelaporId,
      kunci: `tiket:${t.id}:konfirmasi-h${HARI_PENGINGAT_KONFIRMASI}`,
      ticketId: t.id,
      judul: `Tiket ${t.kode} menunggu konfirmasi Anda`,
      teks: `"${t.judul}" sudah selesai. Tiket ditutup otomatis bila tidak dikonfirmasi dalam ${HARI_TUTUP_OTOMATIS} hari sejak selesai.`,
      tautan,
      push: { judul: `Konfirmasi tiket ${t.kode}`, teks: "Mohon konfirmasi dan beri penilaian." },
      wa: {
        teks: waTeks(ctx, tautan, [
          `⏳ Tiket *${t.kode}* (${t.kategoriLabel}) menunggu konfirmasi Anda.`,
          `Tiket ditutup otomatis ${HARI_TUTUP_OTOMATIS} hari setelah selesai bila belum dikonfirmasi.`,
        ]),
        wajib: false,
        mendesak: false,
        tundaMenit: 0,
      },
    },
  ];
}

export function rencanaDitutupOtomatis(t: KonteksNotifTiket): RencanaNotifikasi[] {
  const hasil: RencanaNotifikasi[] = [
    {
      userId: t.pelaporId,
      kunci: `tiket:${t.id}:tutup-otomatis:pelapor`,
      ticketId: t.id,
      judul: `Tiket ${t.kode} ditutup otomatis`,
      teks: `"${t.judul}" ditutup karena belum dikonfirmasi dalam ${HARI_TUTUP_OTOMATIS} hari.`,
      tautan: tautanPelapor(t.kode),
      push: null,
      wa: null,
    },
  ];
  if (t.assigneeId && t.assigneeId !== t.pelaporId) {
    hasil.push({
      userId: t.assigneeId,
      kunci: `tiket:${t.id}:tutup-otomatis:pic`,
      ticketId: t.id,
      judul: `Tiket ${t.kode} ditutup otomatis`,
      teks: `"${t.judul}" ditutup tanpa penilaian karena pelapor tidak mengonfirmasi.`,
      tautan: tautanPetugas(t.kode),
      push: null,
      wa: null,
    });
  }
  return hasil;
}

// ── SLA ─────────────────────────────────────────────────────────────────────
export type TiketSla = { id: string; kode: string; judul: string; assigneeId: string | null };

// Penanggung jawab tiket; bila belum ditugaskan, semua petugas bidang.
function penerimaSla(t: TiketSla, petugas: PetugasBidang[]): string[] {
  if (t.assigneeId && petugas.some((p) => p.id === t.assigneeId)) return [t.assigneeId];
  return unik(petugas).map((p) => p.id);
}

// Mendekati tenggat: aplikasi + push.
export function rencanaSlaMendekati(t: TiketSla, petugas: PetugasBidang[], sisaJam: number): RencanaNotifikasi[] {
  return penerimaSla(t, petugas).map((userId) => ({
    userId,
    kunci: `sla:${t.id}:mendekati:${userId}`,
    ticketId: t.id,
    judul: `Tenggat tiket ${t.kode} segera tiba`,
    teks: `"${t.judul}" perlu diselesaikan dalam sekitar ${sisaJam} jam lagi.`,
    tautan: tautanPetugas(t.kode),
    push: { judul: `Tenggat ${t.kode} segera tiba`, teks: `Sisa sekitar ${sisaJam} jam.` },
    wa: null,
  }));
}

// Lewat tenggat: penanggung jawab dan admin bidang, aplikasi + push + WA (wajib).
// Petugas lain di bidang (bila belum ditugaskan) hanya aplikasi + push.
export function rencanaSlaTerlampaui(ctx: KonteksAturan, t: TiketSla, petugas: PetugasBidang[]): RencanaNotifikasi[] {
  const tautan = tautanPetugas(t.kode);
  const penerima = new Set(penerimaSla(t, petugas));
  for (const p of petugas) if (p.admin) penerima.add(p.id);
  const lewatWa = new Set(petugas.filter((p) => p.admin).map((p) => p.id));
  if (t.assigneeId && penerima.has(t.assigneeId)) lewatWa.add(t.assigneeId);

  return [...penerima].map((userId) => ({
    userId,
    kunci: `sla:${t.id}:terlampaui:${userId}`,
    ticketId: t.id,
    judul: `Tiket ${t.kode} melewati tenggat`,
    teks: `"${t.judul}" belum selesai dan sudah melewati target penyelesaian. Mohon segera ditindaklanjuti.`,
    tautan,
    push: { judul: `${t.kode} melewati tenggat`, teks: "Mohon segera ditindaklanjuti." },
    wa: lewatWa.has(userId)
      ? {
          teks: waTeks(ctx, tautan, [
            `⏰ Tiket *${t.kode}* melewati target penyelesaian.`,
            "Mohon segera ditindaklanjuti:",
          ]),
          wajib: true,
          mendesak: lewatWa.size === 1,
          tundaMenit: 0,
        }
      : null,
  }));
}

// Pengingat lewat tenggat: aplikasi saja (ringkasan WA pagi menyusul terpisah).
export function rencanaSlaPengingat(t: TiketSla, petugas: PetugasBidang[], ke: number, hari: number): RencanaNotifikasi[] {
  return penerimaSla(t, petugas).map((userId) => ({
    userId,
    kunci: `sla:${t.id}:pengingat-${ke}:${userId}`,
    ticketId: t.id,
    judul: `Pengingat: tiket ${t.kode} masih lewat tenggat`,
    teks: `"${t.judul}" sudah ${hari} hari melewati target penyelesaian dan belum selesai.`,
    tautan: tautanPetugas(t.kode),
    push: null,
    wa: null,
  }));
}

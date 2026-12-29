"use client";

/**
 * Pengaturan notifikasi di aplikasi ponsel: push di perangkat ini dan pilihan
 * WhatsApp. Tugas baru, SLA dan akun tetap dikirim lewat WhatsApp.
 */

import { Button } from "@/presentation/components/ui/button";
import { Switch } from "@/presentation/components/ui/switch";
import { usePushPerangkat, type StatusPush } from "@/presentation/hooks/use-push-perangkat";
import {
  usePreferensiNotifikasi,
  useUbahPreferensiNotifikasi,
} from "@/presentation/hooks/use-preferensi-notifikasi";

const KETERANGAN_PUSH: Record<StatusPush, string> = {
  memuat: "Memeriksa perangkat…",
  "belum-diatur": "Notifikasi perangkat belum tersedia.",
  "tidak-didukung": "Peramban ini belum mendukung notifikasi perangkat.",
  "perlu-layar-utama":
    "Di iPhone atau iPad, tambahkan Suaraku ke Layar Utama lewat tombol Bagikan, lalu buka dari sana untuk mengaktifkan notifikasi.",
  ditolak: "Notifikasi diblokir. Izinkan notifikasi untuk situs ini di pengaturan peramban.",
  mati: "Dapatkan kabar tiket langsung di ponsel ini.",
  aktif: "Notifikasi aktif di perangkat ini.",
  memproses: "Sebentar…",
};

export function PengaturanNotifikasi() {
  const push = usePushPerangkat();
  const pref = usePreferensiNotifikasi();
  const ubah = useUbahPreferensiNotifikasi();
  const waAktif = pref.data ? !pref.data.waDimatikan : true;

  return (
    <section
      aria-labelledby="pengaturan-notifikasi"
      className="flex flex-col gap-3 rounded-xl border border-border-subtle bg-surface-raised p-3"
    >
      <h2 id="pengaturan-notifikasi" className="text-sm font-semibold text-content-primary">
        Cara Anda dikabari
      </h2>

      {push.status === "belum-diatur" ? null : (
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium text-content-primary">Notifikasi di ponsel ini</span>
            <span role="status" className="text-xs text-content-secondary">
              {push.galat ?? KETERANGAN_PUSH[push.status]}
            </span>
          </div>
          {push.status === "mati" || push.status === "aktif" || push.status === "memproses" ? (
            <Button
              size="sm"
              variant={push.status === "aktif" ? "outline" : "default"}
              disabled={push.status === "memproses"}
              onClick={() => void (push.status === "aktif" ? push.matikan() : push.aktifkan())}
            >
              {push.status === "aktif" ? "Matikan" : "Aktifkan"}
            </Button>
          ) : null}
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <label htmlFor="wa-aktif" className="flex flex-col gap-0.5">
          <span className="text-sm font-medium text-content-primary">Kabar lewat WhatsApp</span>
          <span className="text-xs text-content-secondary">
            Tugas baru, tenggat tiket dan info akun tetap dikirim lewat WhatsApp.
          </span>
        </label>
        <Switch
          id="wa-aktif"
          checked={waAktif}
          disabled={pref.isLoading || ubah.isPending}
          onCheckedChange={(nyala) => ubah.mutate({ waDimatikan: !nyala })}
        />
      </div>
      {ubah.isError ? (
        <p role="alert" className="text-xs text-destructive">
          Gagal menyimpan pilihan WhatsApp. Coba lagi.
        </p>
      ) : null}
    </section>
  );
}

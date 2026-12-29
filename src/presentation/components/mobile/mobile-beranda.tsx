"use client";

/**
 * Beranda aplikasi ponsel: ajakan melapor kendala dengan foto dan daftar
 * laporan milik pegawai, yang aktif lebih dulu.
 */

import Link from "next/link";
import { motion } from "motion/react";

import { formatRelative } from "@/application/format";
import type { TicketRowDTO } from "@/core/repositories/ITicketRepository";
import { Icon } from "@/presentation/components/icon";
import { TStatus } from "@/presentation/components/ticket-atoms";
import { Button } from "@/presentation/components/ui/button";
import { staggerIn } from "@/presentation/lib/motion";
import { useMyTickets } from "@/presentation/hooks/use-tickets";
import { MOBILE_LAPOR_PATH, mobileTicketHref } from "@/presentation/lib/mobile";

const BATAS_DAFTAR = 10;

/** Laporan aktif dulu, lalu yang terbaru diperbarui. */
export function urutkanLaporan(rows: TicketRowDTO[]): TicketRowDTO[] {
  return [...rows].sort((a, b) => {
    const aktifA = a.status === "DITUTUP" ? 1 : 0;
    const aktifB = b.status === "DITUTUP" ? 1 : 0;
    if (aktifA !== aktifB) return aktifA - aktifB;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function MobileBeranda({ namaDepan }: { namaDepan: string }) {
  const { data: tickets = [], isLoading, isError, refetch } = useMyTickets();
  const laporan = urutkanLaporan(tickets).slice(0, BATAS_DAFTAR);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-content-primary">Halo, {namaDepan}</h1>
        <p className="text-sm text-content-secondary">Ada kendala sarana atau layanan di kantor?</p>
      </div>

      <Link
        href={MOBILE_LAPOR_PATH}
        className="flex items-center gap-4 rounded-2xl border border-border-subtle bg-surface-raised p-4 shadow-elevation-1 transition-[transform,box-shadow] duration-fast ease-out active:scale-[0.99]"
      >
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-primary/10 text-content-brand">
          <Icon name="camera" size={22} />
        </span>
        <span className="flex flex-col">
          <span className="font-semibold text-content-primary">Lapor kendala</span>
          <span className="text-sm text-content-secondary">Potret kendalanya, tulis singkat, kirim.</span>
        </span>
      </Link>

      <section aria-labelledby="laporan-saya" className="flex flex-col gap-3">
        <h2 id="laporan-saya" className="text-base font-semibold text-content-primary">
          Laporan saya
        </h2>
        {isLoading ? (
          <p role="status" className="text-sm text-content-secondary">
            Memuat…
          </p>
        ) : isError ? (
          <div role="alert" className="flex items-center justify-between gap-2 text-sm text-content-secondary">
            <span>Gagal memuat. Periksa koneksi Anda.</span>
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Coba lagi
            </Button>
          </div>
        ) : laporan.length === 0 ? (
          <p className="text-sm text-content-secondary">Belum ada laporan. Laporan yang Anda kirim tampil di sini.</p>
        ) : (
          <ul className="m-0 flex list-none *:mt-0 flex-col gap-2 p-0">
            {laporan.map((t, index) => (
              <motion.li key={t.id} {...staggerIn(index)}>
                <Link
                  href={mobileTicketHref(t.kode)}
                  className="flex flex-col gap-1.5 rounded-xl border border-border-subtle bg-surface-raised p-3 transition-colors duration-fast ease-out hover:bg-surface-sunken"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-content-secondary">{t.kode}</span>
                    <TStatus status={t.status} size="sm" />
                  </span>
                  <span className="font-medium text-content-primary">{t.judul}</span>
                  <span className="text-xs text-content-secondary">
                    {t.kategori.label} · diperbarui {formatRelative(t.updatedAt)}
                  </span>
                </Link>
              </motion.li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

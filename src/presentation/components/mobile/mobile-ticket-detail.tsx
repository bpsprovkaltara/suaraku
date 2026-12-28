"use client";

/**
 * Detail tiket di aplikasi ponsel: status, isi laporan, foto, dan riwayat.
 * Membalas, menilai, dan menutup tiket tetap di versi web untuk tahap ini.
 */

import { formatDate, formatRelative } from "@/application/format";
import { ApiClientError } from "@/presentation/lib/api-client";
import { Icon } from "@/presentation/components/icon";
import { TStatus } from "@/presentation/components/ticket-atoms";
import { Alert, AlertDescription } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { ticketAttachmentUrl, useTicket } from "@/presentation/hooks/use-tickets";
import { pisahkanLampiran } from "@/presentation/lib/mobile";

export function MobileTicketDetail({
  kode,
  baru,
  unggahGagal,
}: {
  kode: string;
  baru: boolean;
  unggahGagal: boolean;
}) {
  const { data: ticket, isLoading, isError, error, refetch } = useTicket(kode);
  const webHref = `/tiket/${encodeURIComponent(kode)}`;

  if (isLoading) {
    return (
      <p role="status" className="text-sm text-content-secondary">
        Memuat laporan…
      </p>
    );
  }

  if (isError || !ticket) {
    const tidakAda = error instanceof ApiClientError && (error.status === 403 || error.status === 404);
    return (
      <div role="alert" className="flex flex-col items-start gap-3 text-sm text-content-secondary">
        <span>
          {tidakAda ? "Laporan tidak ditemukan atau Anda tidak punya akses." : "Gagal memuat. Periksa koneksi Anda."}
        </span>
        {tidakAda ? null : (
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Coba lagi
          </Button>
        )}
      </div>
    );
  }

  const { foto, berkas } = pisahkanLampiran(ticket.attachments);
  const riwayat = [...ticket.events].reverse();

  return (
    <article className="flex flex-col gap-5">
      {baru ? (
        <Alert variant={unggahGagal ? "warning" : "success"}>
          <AlertDescription>
            {unggahGagal
              ? "Laporan terkirim, tetapi sebagian foto gagal diunggah. Anda bisa menambahkannya di versi web."
              : "Laporan terkirim. Petugas bidang terkait sudah diberi tahu."}
          </AlertDescription>
        </Alert>
      ) : null}

      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-content-secondary">{ticket.kode}</span>
          <TStatus status={ticket.status} />
        </div>
        <h1 className="m-0 text-xl font-semibold text-content-primary">{ticket.judul}</h1>
        <p className="m-0 text-sm text-content-secondary">
          {ticket.kategori.label} · ditangani {ticket.bidangLabel}
        </p>
      </header>

      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-content-secondary">Dilaporkan</dt>
        <dd className="m-0 text-content-primary">{formatDate(ticket.createdAt, true)}</dd>
        {ticket.lokasi ? (
          <>
            <dt className="text-content-secondary">Lokasi</dt>
            <dd className="m-0 text-content-primary">{ticket.lokasi}</dd>
          </>
        ) : null}
        <dt className="text-content-secondary">Petugas</dt>
        <dd className="m-0 text-content-primary">{ticket.assignee?.nama ?? "Belum ditugaskan"}</dd>
      </dl>

      <p className="whitespace-pre-wrap text-sm text-content-primary">{ticket.deskripsi}</p>

      {foto.length > 0 ? (
        <section aria-labelledby="detail-foto" className="flex flex-col gap-2">
          <h2 id="detail-foto" className="text-sm font-semibold text-content-primary">
            Foto
          </h2>
          <ul className="m-0 grid list-none *:mt-0 grid-cols-3 gap-2 p-0">
            {foto.map((a, i) => (
              <li key={a.id}>
                <a href={ticketAttachmentUrl(ticket.kode, a.id)} target="_blank" rel="noopener">
                  {/* eslint-disable-next-line @next/next/no-img-element -- lampiran ber-otorisasi dari API, bukan aset Next */}
                  <img
                    src={ticketAttachmentUrl(ticket.kode, a.id)}
                    alt={`Foto ${i + 1} laporan`}
                    loading="lazy"
                    className="aspect-square w-full rounded-lg border border-border-subtle object-cover"
                  />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {berkas.length > 0 ? (
        <ul className="m-0 flex list-none *:mt-0 flex-col gap-1 p-0 text-sm">
          {berkas.map((a) => (
            <li key={a.id}>
              <a
                href={ticketAttachmentUrl(ticket.kode, a.id)}
                className="inline-flex items-center gap-2 text-content-brand underline-offset-4 hover:underline"
              >
                <Icon name="fileText" size={16} />
                {a.namaFile}
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      <section aria-labelledby="detail-riwayat" className="flex flex-col gap-2">
        <h2 id="detail-riwayat" className="text-sm font-semibold text-content-primary">
          Riwayat
        </h2>
        <ol className="m-0 flex list-none *:mt-0 flex-col gap-3 border-l border-border-subtle p-0 pl-4">
          {riwayat.map((e) => (
            <li key={e.id} className="flex flex-col gap-0.5">
              <span className="text-sm text-content-primary">{e.teks}</span>
              <span className="text-xs text-content-secondary">
                {e.user?.nama ?? "Sistem"} · {formatRelative(e.createdAt)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Button asChild variant="outline" size="lg">
        <a href={webHref}>Balas atau tutup di versi web</a>
      </Button>
    </article>
  );
}

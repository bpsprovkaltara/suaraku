"use client";

import { useEffect, useState } from "react";

import { Button } from "@/presentation/components/ui/button";
import { reportSsoResult } from "@/presentation/lib/sso-handshake";
import type { SsoErrorCode } from "@/shared/config/accounts-sso";

type Result = { target: string; error: SsoErrorCode | null };

/** Laporkan hasil masuk ke tab awal lalu tutup tab ini; tanpa balasan, lanjut ke `target` di tab ini. */
export function SsoCompleteClient({ requestId, target, error }: Result & { requestId: string }) {
  const [stillOpen, setStillOpen] = useState(false);

  useEffect(
    () =>
      reportSsoResult(
        { requestId, next: target, error },
        {
          ack: () => window.close(),
          stillOpen: () => setStillOpen(true),
          noAck: () => window.location.replace(target),
        },
      ),
    [requestId, target, error],
  );

  return (
    <section role="status" aria-live="polite">
      {stillOpen ? (
        <SsoStillOpen target={target} error={error} />
      ) : (
        <h1 className="text-2xl font-medium tracking-[-0.02em]">Menyelesaikan proses masuk…</h1>
      )}
    </section>
  );
}

/** Peramban menahan penutupan tab: jangan buka aplikasi kembar, cukup beri tahu. */
export function SsoStillOpen({ target, error }: Result) {
  return (
    <>
      <h1 className="text-2xl font-medium tracking-[-0.02em]">{error ? "Belum berhasil masuk" : "Berhasil masuk"}</h1>
      <p className="mt-3 mb-0 text-base leading-relaxed text-foam">
        {error ? "Penjelasannya ada di tab utama Anda." : "Aplikasi sudah terbuka di tab utama Anda."} Anda dapat menutup
        tab ini.
      </p>
      <Button
        asChild
        variant="outline"
        className="mt-6 h-11 rounded-full border-white/30 bg-transparent px-5 text-base text-white hover:border-white hover:bg-white/10 hover:text-white"
      >
        <a href={target}>{error ? "Kembali ke halaman masuk" : "Buka di tab ini"}</a>
      </Button>
    </>
  );
}

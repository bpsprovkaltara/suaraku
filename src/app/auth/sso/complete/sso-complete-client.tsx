"use client";

import { useEffect, useState } from "react";

import { Button } from "@/presentation/components/ui/button";
import { completeSsoTab, type SsoCompleteStatus } from "@/presentation/lib/sso-handshake";
import type { SsoErrorCode } from "@/shared/config/accounts-sso";

/** Jembatan klien di `/auth/sso/complete`: kirim `sso:done`, tunggu `sso:ack`, lalu tutup tab atau tampilkan fallback. */
export function SsoCompleteClient({
  requestId,
  next,
  error,
  initialStatus = "pending",
}: {
  requestId: string;
  next: string;
  error: SsoErrorCode | null;
  initialStatus?: SsoCompleteStatus;
}) {
  const [status, setStatus] = useState<SsoCompleteStatus>(initialStatus);

  useEffect(() => {
    return completeSsoTab({
      requestId,
      next,
      error,
      onStatusChange: setStatus,
    });
  }, [requestId, next, error]);

  if (status === "close-blocked") {
    const fallbackHref = error ? `/login?sso_error=${error}` : next;
    return (
      <section className="rounded-lg border border-white/20 bg-white/5 p-6">
        <h1 className="text-2xl font-medium tracking-[-0.02em]">
          {error ? "Proses masuk belum berhasil" : "Berhasil masuk"}
        </h1>
        <p role="status" aria-live="polite" className="mt-3 mb-0 text-base leading-relaxed text-foam">
          {error
            ? "Informasi kegagalan sudah ditampilkan di tab utama Anda. Anda dapat menutup tab ini."
            : "Berhasil masuk — aplikasi sudah terbuka di tab utama Anda. Anda dapat menutup tab ini."}
        </p>
        <div className="mt-6">
          <Button
            asChild
            variant="outline"
            className="h-11 rounded-full border-white/30 bg-transparent px-5 text-base text-white hover:border-white hover:bg-white/10 hover:text-white"
          >
            <a href={fallbackHref}>{error ? "Kembali ke halaman masuk" : "Buka di tab ini"}</a>
          </Button>
        </div>
      </section>
    );
  }

  const liveMessage =
    status === "closing"
      ? error
        ? "Mengembalikan hasil ke tab utama…"
        : "Berhasil masuk. Menutup tab ini…"
      : status === "redirecting"
        ? "Mengalihkan ke Suaraku…"
        : "Menghubungkan ke tab utama Suaraku…";

  return (
    <section>
      <h1 className="text-2xl font-medium tracking-[-0.02em]">Menyelesaikan proses masuk…</h1>
      <p role="status" aria-live="polite" className="mt-3 mb-0 text-base leading-relaxed text-foam">
        {liveMessage}
      </p>
    </section>
  );
}

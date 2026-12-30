"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { ALERT_IN } from "@/presentation/lib/motion-classes";
import { listenForSso, openSsoTab } from "@/presentation/lib/sso-handshake";
import { SSO_ERROR_MESSAGES } from "@/shared/config/accounts-sso";

const STATUS_TEXT = {
  idle: "",
  waiting: "Selesaikan proses masuk di tab baru. Tekan tombol lagi bila tab itu tertutup.",
  success: "Berhasil masuk. Membuka Suaraku…",
};

/** Halaman masuk saat SSO aktif: satu tombol yang membuka Accounts di tab baru. */
export function LoginSso({ notice, next }: { notice?: string; next: string | null }) {
  const [error, setError] = useState(notice);
  const [status, setStatus] = useState<keyof typeof STATUS_TEXT>("idle");
  const requestId = useRef<string | null>(null);

  useEffect(
    () =>
      listenForSso({
        isMine: (id) => id === requestId.current,
        success: () => {
          setError(undefined);
          setStatus("success");
          // Navigasi penuh supaya cookie sesi yang baru ikut terbaca.
          window.location.replace(next ?? "/beranda");
        },
        error: (code) => {
          setError(SSO_ERROR_MESSAGES[code]);
          setStatus("idle");
        },
      }),
    [next],
  );

  function handleClick() {
    setError(undefined);
    requestId.current = openSsoTab(next);
    if (requestId.current) setStatus("waiting");
  }

  return (
    <>
      <h1 className="text-[clamp(2.5rem,3.6vw,3.25rem)] leading-[1.03] font-light tracking-[-0.04em]">
        Masuk ke Suaraku
      </h1>
      <p className="mt-4 mb-0 text-base text-foam">
        Gunakan akun tunggal pegawai BPS Provinsi Kalimantan Utara.
      </p>

      {error && (
        <Alert
          variant="danger"
          showIcon
          className={`mt-7 border-white/25 bg-white/10 text-white [&>svg]:text-voice ${ALERT_IN}`}
        >
          <AlertDescription className="text-base leading-snug text-white">{error}</AlertDescription>
        </Alert>
      )}

      <div className="mt-9 flex flex-col">
        <Button
          type="button"
          loading={status === "success"}
          onClick={handleClick}
          className="h-14 w-full rounded-full bg-voice text-lg font-semibold text-night hover:bg-white"
        >
          Masuk dengan SSO BPS Kaltara
        </Button>

        <Link
          href={`/login?${new URLSearchParams({ local: "1", ...(next && { next }) })}`}
          className="mt-4 self-center text-sm text-foam underline underline-offset-4 hover:text-white"
        >
          Akses admin darurat
        </Link>

        <p role="status" aria-live="polite" className="mt-4 mb-0 min-h-6 text-sm leading-relaxed text-foam">
          {STATUS_TEXT[status]}
        </p>
      </div>
    </>
  );
}

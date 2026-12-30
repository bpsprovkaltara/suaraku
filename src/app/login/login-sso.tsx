"use client";

import { useEffect, useRef, useState } from "react";

import { Alert, AlertDescription } from "@/presentation/components/ui/alert";
import { Button } from "@/presentation/components/ui/button";
import { ALERT_IN } from "@/presentation/lib/motion-classes";
import { createLoginSsoSession } from "@/presentation/lib/sso-handshake";
import { SSO_ERROR_MESSAGES } from "@/shared/config/accounts-sso";

type SsoViewStatus = "idle" | "waiting" | "redirecting-sso" | "redirecting-app";

const STATUS_TEXT: Record<SsoViewStatus, string> = {
  idle: "",
  waiting: "Tab masuk Accounts terbuka. Selesaikan proses masuk di tab baru, atau tekan tombol lagi bila tab tertutup.",
  "redirecting-sso": "Mengalihkan ke layanan SSO…",
  "redirecting-app": "Berhasil masuk. Mengalihkan ke Suaraku…",
};

/** Halaman masuk SSO-first: tombol tunggal membuka tab penuh baru dan mendengarkan jabat tangan BroadcastChannel. */
export function LoginSso({
  notice = null,
  next = null,
}: {
  notice?: string | null;
  next?: string | null;
}) {
  const [channelError, setChannelError] = useState<string | null>(null);
  const [dismissedNotice, setDismissedNotice] = useState(false);
  const [status, setStatus] = useState<SsoViewStatus>("idle");
  const sessionRef = useRef<ReturnType<typeof createLoginSsoSession> | null>(null);
  const error = channelError ?? (dismissedNotice ? null : notice);

  useEffect(() => {
    const session = createLoginSsoSession({
      next,
      onSuccess: () => {
        setChannelError(null);
        setDismissedNotice(true);
        setStatus("redirecting-app");
      },
      onError: (code) => {
        setStatus("idle");
        setChannelError(SSO_ERROR_MESSAGES[code]);
      },
    });
    sessionRef.current = session;
    return () => {
      session.dispose();
      sessionRef.current = null;
    };
  }, [next]);

  function handleSsoClick() {
    setChannelError(null);
    setDismissedNotice(true);
    const result = sessionRef.current?.start();
    if (!result) return;
    setStatus(result.mode === "tab" ? "waiting" : "redirecting-sso");
  }

  const redirecting = status === "redirecting-sso" || status === "redirecting-app";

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
          loading={redirecting}
          onClick={handleSsoClick}
          className="h-14 w-full rounded-full bg-voice text-lg font-semibold text-night hover:bg-white"
        >
          Masuk dengan SSO BPS Kaltara
        </Button>

        <p role="status" aria-live="polite" className="mt-4 mb-0 min-h-6 text-sm leading-relaxed text-foam">
          {STATUS_TEXT[status]}
        </p>
      </div>
    </>
  );
}

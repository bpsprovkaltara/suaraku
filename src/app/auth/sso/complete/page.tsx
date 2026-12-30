import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { albertSans } from "@/app/landing-font";
import { parseSsoError, sanitizeRequestId } from "@/shared/config/accounts-sso";
import { sanitizeInternalPath } from "@/shared/validations/internal-path.validation";

import { SsoCompleteClient } from "./sso-complete-client";

export const dynamic = "force-dynamic";

/** Halaman ringan same-origin yang menutup tab baru sesudah jabat tangan BroadcastChannel dengan tab `/login`. */
export default async function SsoCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ rid?: string; next?: string; error?: string }>;
}) {
  const { rid, next, error } = await searchParams;
  const requestId = sanitizeRequestId(rid);
  const safeNext = sanitizeInternalPath(next) ?? "/beranda";
  const hasError = typeof error === "string" && error.length > 0;
  const errorCode = hasError ? (parseSsoError(error) ?? "sso_denied") : null;

  if (!requestId) {
    redirect(errorCode ? `/login?sso_error=${errorCode}` : safeNext);
  }

  return (
    <div className={`landing ${albertSans.variable} login flex min-h-dvh flex-col px-6 sm:px-10`}>
      <header className="flex h-20 items-center">
        <Link href="/" aria-label="Suaraku, ke halaman depan">
          <Image src="/suaraku-putih.svg" alt="" width={99} height={48} className="h-12 w-auto" />
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center py-10">
        <SsoCompleteClient requestId={requestId} next={safeNext} error={errorCode} />
      </main>
    </div>
  );
}

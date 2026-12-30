import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { albertSans } from "@/app/landing-font";
import { getLoginSession } from "@/application/auth/login-session";
import { parseSsoError, sanitizeRequestId } from "@/shared/config/accounts-sso";
import { sanitizeInternalPath } from "@/shared/validations/internal-path.validation";

import { SsoCompleteClient } from "./sso-complete-client";

/** Akhir login di tab baru: mengabari tab `/login` lalu menutup diri. */
export default async function SsoCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ rid?: string; next?: string; error?: string }>;
}) {
  const { rid, next, error } = await searchParams;
  const requestId = sanitizeRequestId(rid);
  const safeNext = sanitizeInternalPath(next);
  const errorCode = error ? (parseSsoError(error) ?? "sso_denied") : null;
  const target = errorCode
    ? `/login?${new URLSearchParams({ sso_error: errorCode, ...(safeNext && { next: safeNext }) })}`
    : (safeNext ?? "/beranda");
  // Tanpa sesi, alamat ini dibuka langsung atau oleh situs lain: jangan kabarkan keberhasilan ke tab lain.
  if (!requestId || (!errorCode && !(await getLoginSession()).user)) redirect(target);

  return (
    <div className={`landing ${albertSans.variable} login flex min-h-dvh flex-col px-6 sm:px-10`}>
      <header className="flex h-20 items-center">
        <Link href="/" aria-label="Suaraku, ke halaman depan">
          <Image src="/suaraku-putih.svg" alt="" width={99} height={48} className="h-12 w-auto" />
        </Link>
      </header>

      <main className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center py-10">
        <SsoCompleteClient requestId={requestId} target={target} error={errorCode} />
      </main>
    </div>
  );
}

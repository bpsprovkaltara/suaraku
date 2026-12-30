import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getLoginSession } from "@/application/auth/login-session";
import { roleHome } from "@/application/rbac/home";
import {
  isAccountsSsoEnabled,
  parseSsoError,
  SSO_ERROR_MESSAGES,
  SSO_NO_ACCESS_MESSAGE,
} from "@/shared/config/accounts-sso";
import { sanitizeInternalPath } from "@/shared/validations/internal-path.validation";
import { LoginWater } from "@/presentation/components/landing/login-water";

import { albertSans } from "../landing-font";
import { LoginForm } from "./login-form";
import { LoginSso } from "./login-sso";

/** Halaman masuk seirama dengan halaman depan: warna `landing.css`, logo di sudut yang sama, dan air malamnya di belakang seluruh halaman. */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sso_error?: string; next?: string; local?: string }>;
}) {
  const { sso_error: ssoError = "", next, local } = await searchParams;
  const safeNext = sanitizeInternalPath(next);
  const { user, inactive } = await getLoginSession();
  if (user) redirect(safeNext ?? roleHome(user.role));

  const ssoEnabled = isAccountsSsoEnabled();
  const parsedError = parseSsoError(ssoError);
  const ssoNotice = ssoEnabled && parsedError ? SSO_ERROR_MESSAGES[parsedError] : undefined;
  const notice = inactive ? SSO_NO_ACCESS_MESSAGE : ssoNotice;
  const showLocalForm = !ssoEnabled || local === "1";

  return (
    <div className={`landing ${albertSans.variable} login relative isolate grid min-h-dvh lg:grid-cols-[var(--login-form)_minmax(0,1fr)]`}>
      <LoginWater />
      <div className="flex flex-col px-6 sm:px-10">
        <header className="flex h-20 items-center">
          <Link href="/" aria-label="Suaraku, ke halaman depan">
            <Image src="/suaraku-putih.svg" alt="" width={99} height={48} className="h-12 w-auto" />
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center py-10 lg:mx-0">
          {showLocalForm ? (
            <Suspense fallback={null}>
              <LoginForm notice={notice} />
            </Suspense>
          ) : (
            <LoginSso notice={notice} next={safeNext} />
          )}
        </main>
      </div>

      {/* Di ponsel ruang kosong ini memperlihatkan airnya di antara formulir dan tulisan penutup. */}
      <aside className="flex flex-col justify-end pt-44">
        <div className="px-6 pt-6 pb-10 sm:px-10 lg:pt-4 lg:pb-12">
          <p className="m-0 hidden text-[clamp(2.5rem,4.4vw,4.5rem)] leading-[1.02] font-light tracking-[-0.05em] lg:block">
            Suara kecil pun sampai.
          </p>
          <p className="m-0 text-sm leading-relaxed text-foam lg:mt-6">
            Tempat pegawai BPS Kalimantan Utara melapor, bertanya, dan berpendapat.
            <span className="mt-1 block">&copy; 2026 Badan Pusat Statistik Provinsi Kalimantan Utara</span>
          </p>
        </div>
      </aside>
    </div>
  );
}

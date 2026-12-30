import "@/presentation/styles/chrome.css";
import Link from "next/link";
import { Suspense } from "react";

import { resolveResolveShareTokenUseCase } from "@/application/composition/voting";
import {
  PESAN_PENDAFTARAN_TERTUTUP,
  shareTokenDariNext,
  votingMembukaPendaftaran,
} from "@/core/services/voting/share-registration";
import { Alert, AlertDescription } from "@/presentation/components/ui/alert";
import { LinkButton } from "@/presentation/components/ui/link-button";
import { isOk } from "@/shared-kernel/result";

import { DaftarForm } from "./daftar-form";

type Props = {
  searchParams: Promise<{ next?: string | string[] }>;
};

// Formulir hanya tampil untuk tautan voting yang masih berjalan. Pemeriksaan
// yang mengikat tetap ada di RegisterVoter; ini hanya supaya pengunjung tanpa
// tautan langsung tahu harus ke mana, bukan mengisi formulir lalu ditolak.
async function pendaftaranTerbuka(next: string | null): Promise<boolean> {
  const token = shareTokenDariNext(next);
  if (!token) return false;
  const result = await resolveResolveShareTokenUseCase().execute(token);
  return isOk(result) && votingMembukaPendaftaran(result.value, new Date());
}

const STATS = [
  { value: "5", label: "Bidang penanganan" },
  { value: "7", label: "Kategori layanan" },
  { value: "1.8 hr", label: "Rata-rata tuntas" },
];

export default async function DaftarPage({ searchParams }: Props) {
  const raw = (await searchParams).next;
  const next = typeof raw === "string" ? raw : null;
  const terbuka = await pendaftaranTerbuka(next);

  return (
    <div className="t-login">
      <aside className="t-login__brand">
        <div className="t-login__texture" />
        <div className="t-login__aurora" aria-hidden />

        <div className="t-login__brandtop">
          <div className="t-login__logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/suaraku.svg"
              alt="Suaraku"
              style={{ height: 64, width: "auto" }}
            />
          </div>
        </div>

        <div className="t-login__hero">
          <h2>
            Suarakan pendapatmu, <br />
            <em>apresiasi untuk yang terbaik</em>.
          </h2>
          <p>
            Langsung ikut voting dan nikmati seluruh layanan Suaraku.
          </p>
        </div>

        <div className="t-login__brandfoot">
          <div className="t-login__stats">
            {STATS.map((s) => (
              <div key={s.label} className="stat">
                <b>{s.value}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
          <div className="t-login__foot">
            © {2026} Badan Pusat Statistik Provinsi Kalimantan Utara.
          </div>
        </div>
      </aside>

      <div className="t-login__form">
        {terbuka ? (
          <Suspense fallback={null}>
            <DaftarForm />
          </Suspense>
        ) : (
          <div className="t-login__card">
            <h1>Daftar Akun</h1>
            <Alert variant="warning" showIcon className="mb-4">
              <AlertDescription>{PESAN_PENDAFTARAN_TERTUTUP}</AlertDescription>
            </Alert>
            <p className="sub text-center">
              Sudah punya akun?{" "}
              <LinkButton asChild variant="link" size="sm" className="h-auto px-0">
                <Link href="/login">Masuk di sini</Link>
              </LinkButton>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

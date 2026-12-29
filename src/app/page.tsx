import type { Metadata } from "next";

import { LandingPage } from "@/presentation/components/landing/landing-page";

import { albertSans } from "./landing-font";

export const metadata: Metadata = {
  title: { absolute: "Suaraku, BPS Provinsi Kalimantan Utara" },
  description: "Tempat pegawai BPS Kalimantan Utara melapor, bertanya, dan berpendapat.",
};

/** Halaman depan bagi tamu; pengguna yang sudah masuk dialihkan `proxy.ts` ke beranda perannya. */
export default function Home() {
  return (
    <div className={`landing ${albertSans.variable}`}>
      <LandingPage />
    </div>
  );
}

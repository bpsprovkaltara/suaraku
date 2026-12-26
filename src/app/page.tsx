import type { Metadata } from "next";
import { Albert_Sans } from "next/font/google";

import { LandingPage } from "@/presentation/components/landing/landing-page";

const albertSans = Albert_Sans({
  subsets: ["latin"],
  variable: "--font-albert-sans",
  display: "swap",
});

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

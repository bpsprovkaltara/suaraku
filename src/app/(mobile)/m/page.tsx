import type { Metadata } from "next";

import { requireUser } from "@/application/auth/session";
import { MobileBeranda } from "@/presentation/components/mobile/mobile-beranda";

export const metadata: Metadata = { title: "Beranda" };

export default async function MobileBerandaPage() {
  const user = await requireUser();
  const namaDepan = user.name?.trim().split(/\s+/)[0] || "Anda";
  return <MobileBeranda namaDepan={namaDepan} />;
}

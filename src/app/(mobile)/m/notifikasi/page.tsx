import type { Metadata } from "next";

import { requireUser } from "@/application/auth/session";
import { MobileNotifikasi } from "@/presentation/components/mobile/mobile-notifikasi";

export const metadata: Metadata = { title: "Notifikasi" };

export default async function MobileNotifikasiPage() {
  await requireUser();
  return <MobileNotifikasi />;
}

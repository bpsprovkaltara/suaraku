import type { Metadata } from "next";

import { requireUser } from "@/application/auth/session";
import { MobileLaporForm } from "@/presentation/components/mobile/mobile-lapor-form";

export const metadata: Metadata = { title: "Lapor kendala" };

export default async function MobileLaporPage() {
  await requireUser();
  return <MobileLaporForm />;
}

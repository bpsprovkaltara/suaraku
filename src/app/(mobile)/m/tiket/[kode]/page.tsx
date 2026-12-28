import type { Metadata } from "next";

import { requireUser } from "@/application/auth/session";
import { MobileTicketDetail } from "@/presentation/components/mobile/mobile-ticket-detail";

export const metadata: Metadata = { title: "Laporan" };

export default async function MobileTicketPage({
  params,
  searchParams,
}: {
  params: Promise<{ kode: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const [{ kode }, query] = await Promise.all([params, searchParams]);
  return (
    <MobileTicketDetail
      kode={decodeURIComponent(kode)}
      baru={query.baru === "1"}
      unggahGagal={query.unggahGagal === "1"}
    />
  );
}

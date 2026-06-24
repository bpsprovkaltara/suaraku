import { requireUser } from "@/application/auth/session";
import { AspirasiDetail } from "./aspirasi-detail";

export default async function AspirasiDetailPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const user = await requireUser();

  return <AspirasiDetail kode={decodeURIComponent(kode)} viewerId={user.id} />;
}

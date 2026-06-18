import { requireUser } from "@/application/auth/session";
import { TicketDetail } from "./ticket-detail";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const user = await requireUser();

  return (
    <TicketDetail
      kode={decodeURIComponent(kode)}
      viewer={{ id: user.id, role: user.role, bidangId: user.bidangId }}
    />
  );
}

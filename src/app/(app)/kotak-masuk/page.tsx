import { requireRole } from "@/application/auth/session";
import { InboxTable } from "./inbox-table";

export default async function KotakMasukPage() {
  const user = await requireRole("ADMIN", "SUPERADMIN", "PIMPINAN");
  const bidangId = user.role === "ADMIN" ? user.bidangId : undefined;

  const subtitle =
    user.role === "ADMIN"
      ? "Tiket untuk bidang penanganan Anda."
      : "Seluruh tiket lintas bidang.";

  return <InboxTable bidangId={bidangId} subtitle={subtitle} />;
}

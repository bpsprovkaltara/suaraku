import { requireRole } from "@/application/auth/session";
import {
  inboxStats,
  listInbox,
  listKategoriOptions,
} from "@/application/tickets/queries";
import { InboxTable } from "./inbox-table";

export default async function KotakMasukPage() {
  const user = await requireRole("ADMIN", "SUPERADMIN", "PIMPINAN");
  const bidangId = user.role === "ADMIN" ? user.bidangId : null;

  const [rows, stats, cats] = await Promise.all([
    listInbox(bidangId),
    inboxStats(bidangId),
    listKategoriOptions(bidangId),
  ]);

  const subtitle =
    user.role === "ADMIN"
      ? "Tiket untuk bidang penanganan Anda."
      : "Seluruh tiket lintas bidang.";

  return <InboxTable rows={rows} stats={stats} cats={cats} subtitle={subtitle} />;
}

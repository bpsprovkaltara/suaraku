import { requireRole } from "@/application/auth/session";
import { ReportView } from "./report-view";

export default async function LaporanPage() {
  const user = await requireRole("SUPERADMIN", "PIMPINAN");
  return <ReportView canSeeFeedback={user.role === "SUPERADMIN"} />;
}

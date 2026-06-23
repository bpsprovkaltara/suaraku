import { requireRole } from "@/application/auth/session";
import { ReportView } from "./report-view";

export default async function LaporanPage() {
  await requireRole("SUPERADMIN", "PIMPINAN");
  return <ReportView />;
}

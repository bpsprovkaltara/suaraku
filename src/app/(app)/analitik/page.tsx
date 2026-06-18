import { requireRole } from "@/application/auth/session";
import { AnalyticsView } from "./analytics-view";

export default async function AnalitikPage() {
  await requireRole("SUPERADMIN", "PIMPINAN");
  return <AnalyticsView />;
}

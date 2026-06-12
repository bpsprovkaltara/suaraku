import { requireRole } from "@/application/auth/session";
import { serviceAnalytics } from "@/application/tickets/queries";
import { inboxScopeFor } from "@/core/use-cases/tickets/ticket-authorization";
import { AnalyticsView } from "./analytics-view";

export default async function AnalitikPage() {
  const user = await requireRole("SUPERADMIN", "PIMPINAN");
  const data = await serviceAnalytics(inboxScopeFor(user));
  return <AnalyticsView data={data} />;
}

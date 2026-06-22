import { requireRole } from "@/application/auth/session";
import { WaMonitor } from "./wa-monitor";

export default async function NotifikasiPage() {
  await requireRole("SUPERADMIN");
  return <WaMonitor />;
}

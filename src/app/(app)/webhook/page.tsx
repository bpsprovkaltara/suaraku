import { requireRole } from "@/application/auth/session";
import { WebhookManagement } from "./webhook-management";

export default async function WebhookPage() {
  await requireRole("SUPERADMIN");
  return <WebhookManagement />;
}

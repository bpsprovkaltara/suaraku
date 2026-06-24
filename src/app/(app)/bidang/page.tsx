import { requireRole } from "@/application/auth/session";
import { BidangManagement } from "./bidang-management";

export default async function BidangPage() {
  await requireRole("SUPERADMIN");
  return <BidangManagement />;
}

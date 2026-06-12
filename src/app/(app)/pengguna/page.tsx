import { requireRole } from "@/application/auth/session";
import { UsersManager } from "./users-manager";

export default async function PenggunaPage() {
  const user = await requireRole("SUPERADMIN");
  return <UsersManager currentUserId={user.id} />;
}

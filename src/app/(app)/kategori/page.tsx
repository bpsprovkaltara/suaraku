import { requireRole } from "@/application/auth/session";
import { KategoriManagement } from "./kategori-management";

export default async function KategoriPage() {
  await requireRole("SUPERADMIN");
  return <KategoriManagement />;
}

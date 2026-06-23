import { requireRole } from "@/application/auth/session";
import { KategoriTabs } from "./kategori-tabs";

export default async function KategoriPage() {
  await requireRole("SUPERADMIN");
  return <KategoriTabs />;
}

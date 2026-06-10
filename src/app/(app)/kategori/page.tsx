import { requireRole } from "@/application/auth/session";
import { ComingSoon } from "@/presentation/components/coming-soon";

export default async function KategoriPage() {
  await requireRole("SUPERADMIN");
  return (
    <ComingSoon
      title="Manajemen Kategori"
      desc="Atur kategori tiket dan pemetaannya ke bidang penanganan."
    />
  );
}

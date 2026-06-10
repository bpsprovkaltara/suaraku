import { requireRole } from "@/application/auth/session";
import { ComingSoon } from "@/presentation/components/coming-soon";

export default async function PenggunaPage() {
  await requireRole("SUPERADMIN");
  return (
    <ComingSoon
      title="Manajemen Pengguna"
      desc="Kelola akun pegawai dan admin beserta peran serta bidangnya."
    />
  );
}

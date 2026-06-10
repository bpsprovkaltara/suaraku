import { requireRole } from "@/application/auth/session";
import { ComingSoon } from "@/presentation/components/coming-soon";

export default async function AnalitikPage() {
  await requireRole("SUPERADMIN", "PIMPINAN");
  return (
    <ComingSoon
      title="Analitik Layanan"
      desc="Ringkasan kinerja penanganan tiket dan kepuasan pelapor."
    />
  );
}

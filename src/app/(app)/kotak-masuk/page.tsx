import { requireRole } from "@/application/auth/session";
import { ComingSoon } from "@/presentation/components/coming-soon";

export default async function KotakMasukPage() {
  await requireRole("ADMIN", "SUPERADMIN", "PIMPINAN");
  return (
    <ComingSoon
      title="Kotak Masuk Tiket"
      desc="Antrean tiket masuk untuk ditinjau dan ditangani."
    />
  );
}

import { requireRole } from "@/application/auth/session";
import { ComingSoon } from "@/presentation/components/coming-soon";

export default async function NotifikasiPage() {
  await requireRole("SUPERADMIN");
  return (
    <ComingSoon
      title="Notifikasi & Webhook"
      desc="Konfigurasi kanal notifikasi dan webhook integrasi eksternal."
    />
  );
}

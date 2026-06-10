import { requireUser } from "@/application/auth/session";
import { ComingSoon } from "@/presentation/components/coming-soon";

export default async function BuatPage() {
  await requireUser();
  return (
    <ComingSoon
      title="Buat Tiket"
      desc="Wizard pelaporan tiga langkah (kategori → detail → tinjau) — segera hadir."
    />
  );
}

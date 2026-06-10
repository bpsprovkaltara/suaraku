import { requireUser } from "@/application/auth/session";
import { ComingSoon } from "@/presentation/components/coming-soon";

export default async function TiketSayaPage() {
  await requireUser();
  return (
    <ComingSoon
      title="Tiket Saya"
      desc="Daftar tiket yang Anda laporkan beserta status penanganannya."
    />
  );
}

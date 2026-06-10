import { requireUser } from "@/application/auth/session";
import { ComingSoon } from "@/presentation/components/coming-soon";

export default async function KritikSaranPage() {
  await requireUser();
  return (
    <ComingSoon
      title="Kritik & Saran"
      desc="Sampaikan masukan secara anonim — tanpa identitas, tanpa jejak."
    />
  );
}

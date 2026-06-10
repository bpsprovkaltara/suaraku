import { requireUser } from "@/application/auth/session";
import { ComingSoon } from "@/presentation/components/coming-soon";

export default async function KbPage() {
  await requireUser();
  return (
    <ComingSoon
      title="Knowledge Base"
      desc="Pertanyaan umum dan panduan mandiri seputar layanan internal."
    />
  );
}

import { requireUser } from "@/application/auth/session";
import { AspirasiWizard } from "./aspirasi-wizard";

export default async function BuatAspirasiPage() {
  await requireUser();
  return <AspirasiWizard />;
}

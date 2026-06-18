import { requireUser } from "@/application/auth/session";
import { Wizard } from "./wizard";

export default async function BuatPage() {
  await requireUser();
  return <Wizard />;
}

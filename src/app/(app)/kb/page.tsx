import { requireUser } from "@/application/auth/session";
import { KbView } from "./kb-view";

export default async function KbPage() {
  const user = await requireUser();
  return <KbView role={user.role} />;
}

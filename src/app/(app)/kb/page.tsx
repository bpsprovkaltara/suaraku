import { Suspense } from "react";

import { requireUser } from "@/application/auth/session";
import { KbView } from "./kb-view";

export default async function KbPage() {
  const user = await requireUser();
  return (
    <Suspense fallback={null}>
      <KbView role={user.role} />
    </Suspense>
  );
}

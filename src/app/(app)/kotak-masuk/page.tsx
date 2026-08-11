import { redirect } from "next/navigation";
import { Suspense } from "react";

import { requireRole } from "@/application/auth/session";
import { roleHome } from "@/application/rbac/home";
import { InboxTable } from "./inbox-table";

export default async function KotakMasukPage() {
  const user = await requireRole("ADMIN", "SUPERADMIN", "PIMPINAN", "PEGAWAI");
  // Pegawai hanya boleh masuk bila di-scope ke sebuah bidang (penanggung jawab).
  if (user.role === "PEGAWAI" && !user.bidangId) redirect(roleHome(user.role));

  const scoped = user.role === "ADMIN" || user.role === "PEGAWAI";
  const bidangId = scoped ? user.bidangId : undefined;

  const subtitle = scoped
    ? "Tiket untuk bidang penanganan Anda."
    : "Seluruh tiket lintas bidang.";

  return (
    <Suspense fallback={null}>
      <InboxTable bidangId={bidangId} subtitle={subtitle} />
    </Suspense>
  );
}

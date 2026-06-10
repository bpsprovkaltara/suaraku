import { requireUser } from "@/application/auth/session";
import { listAllKategori } from "@/application/tickets/queries";
import { Wizard } from "./wizard";

export default async function BuatPage() {
  await requireUser();
  const kategori = await listAllKategori();
  return <Wizard kategori={kategori} />;
}

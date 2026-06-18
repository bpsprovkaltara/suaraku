import { requireUser } from "@/application/auth/session";
import { MyTicketsList } from "./my-tickets-list";

export default async function TiketSayaPage() {
  await requireUser();
  return <MyTicketsList />;
}

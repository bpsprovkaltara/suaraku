import { requireUser } from "@/application/auth/session";
import { listMyTickets } from "@/application/tickets/queries";
import { MyTicketsList } from "./my-tickets-list";

export default async function TiketSayaPage() {
  const user = await requireUser();
  const tickets = await listMyTickets(user.id);
  return <MyTicketsList tickets={tickets} />;
}

import { AddTicketReply } from "@/core/use-cases/tickets/AddTicketReply";
import { AssignTicket } from "@/core/use-cases/tickets/AssignTicket";
import { ChangeTicketStatus } from "@/core/use-cases/tickets/ChangeTicketStatus";
import { CloseTicketWithRating } from "@/core/use-cases/tickets/CloseTicketWithRating";
import { CountMyActiveTickets } from "@/core/use-cases/tickets/CountMyActiveTickets";
import { CountOpenInbox } from "@/core/use-cases/tickets/CountOpenInbox";
import { CreateTicket } from "@/core/use-cases/tickets/CreateTicket";
import { GetInboxStats } from "@/core/use-cases/tickets/GetInboxStats";
import { GetServiceAnalytics } from "@/core/use-cases/tickets/GetServiceAnalytics";
import { GetTicketAttachment } from "@/core/use-cases/tickets/GetTicketAttachment";
import { GetTicketDetail } from "@/core/use-cases/tickets/GetTicketDetail";
import { ListInbox } from "@/core/use-cases/tickets/ListInbox";
import { ListMyTickets } from "@/core/use-cases/tickets/ListMyTickets";
import { UploadTicketAttachment } from "@/core/use-cases/tickets/UploadTicketAttachment";
import { PrismaKategoriRepository } from "@/infrastructure/database/repositories/PrismaKategoriRepository";
import { PrismaTicketRepository } from "@/infrastructure/database/repositories/PrismaTicketRepository";
import { LocalFileStorage } from "@/infrastructure/storage/LocalFileStorage";

const repo = () => new PrismaTicketRepository();
const kategoriRepo = () => new PrismaKategoriRepository();
let storage: LocalFileStorage | null = null;
const fileStorage = () => {
  if (!storage) storage = new LocalFileStorage();
  return storage;
};

export const resolveCreateTicketUseCase = () => new CreateTicket(repo(), kategoriRepo());
export const resolveGetTicketDetailUseCase = () => new GetTicketDetail(repo());
export const resolveListMyTicketsUseCase = () => new ListMyTickets(repo());
export const resolveListInboxUseCase = () => new ListInbox(repo());
export const resolveGetInboxStatsUseCase = () => new GetInboxStats(repo());
export const resolveChangeTicketStatusUseCase = () => new ChangeTicketStatus(repo());
export const resolveAssignTicketUseCase = () => new AssignTicket(repo());
export const resolveAddTicketReplyUseCase = () => new AddTicketReply(repo());
export const resolveCloseTicketUseCase = () => new CloseTicketWithRating(repo());
export const resolveCountMyActiveTicketsUseCase = () => new CountMyActiveTickets(repo());
export const resolveCountOpenInboxUseCase = () => new CountOpenInbox(repo());
export const resolveGetServiceAnalyticsUseCase = () => new GetServiceAnalytics(repo());
export const resolveUploadTicketAttachmentUseCase = () =>
  new UploadTicketAttachment(repo(), fileStorage());
export const resolveGetTicketAttachmentUseCase = () =>
  new GetTicketAttachment(repo(), fileStorage());

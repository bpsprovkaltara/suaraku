import { AddForumComment } from "@/core/use-cases/forum/AddForumComment";
import { ListForumComments } from "@/core/use-cases/forum/ListForumComments";
import { MarkCommentSolution } from "@/core/use-cases/forum/MarkCommentSolution";
import { ToggleForumVote } from "@/core/use-cases/forum/ToggleForumVote";
import { PrismaForumRepository } from "@/infrastructure/database/repositories/PrismaForumRepository";
import { PrismaTicketRepository } from "@/infrastructure/database/repositories/PrismaTicketRepository";

const repo = () => new PrismaForumRepository();
const ticketRepo = () => new PrismaTicketRepository();

export const resolveAddForumCommentUseCase = () => new AddForumComment(repo(), ticketRepo());
export const resolveListForumCommentsUseCase = () => new ListForumComments(repo(), ticketRepo());
export const resolveToggleForumVoteUseCase = () => new ToggleForumVote(repo(), ticketRepo());
export const resolveMarkCommentSolutionUseCase = () => new MarkCommentSolution(repo(), ticketRepo());

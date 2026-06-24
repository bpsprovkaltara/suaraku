import { AddForumComment } from "@/core/use-cases/forum/AddForumComment";
import { ListForumComments } from "@/core/use-cases/forum/ListForumComments";
import { MarkCommentSolution } from "@/core/use-cases/forum/MarkCommentSolution";
import { ToggleForumVote } from "@/core/use-cases/forum/ToggleForumVote";
import { PrismaAspirasiRepository } from "@/infrastructure/database/repositories/PrismaAspirasiRepository";
import { PrismaForumRepository } from "@/infrastructure/database/repositories/PrismaForumRepository";

const repo = () => new PrismaForumRepository();
const aspirasiRepo = () => new PrismaAspirasiRepository();

export const resolveAddForumCommentUseCase = () => new AddForumComment(repo(), aspirasiRepo());
export const resolveListForumCommentsUseCase = () => new ListForumComments(repo(), aspirasiRepo());
export const resolveToggleForumVoteUseCase = () => new ToggleForumVote(repo(), aspirasiRepo());
export const resolveMarkCommentSolutionUseCase = () => new MarkCommentSolution(repo(), aspirasiRepo());

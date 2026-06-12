import type { ForumComment } from "@/core/entities/ForumComment";

export type AddForumCommentDTO = {
  ticketId: string;
  userId: string;
  teks: string;
};

// Read model — a comment enriched with author, vote count, and whether the
// viewer has voted on it.
export type ForumCommentDTO = {
  id: string;
  teks: string;
  solusi: boolean;
  createdAt: string;
  author: { nama: string; inisial: string | null };
  votes: number;
  hasVoted: boolean;
};

// Minimal context to authorise a comment-targeted operation.
export type ForumCommentContext = {
  id: string;
  ticketId: string;
  userId: string;
  solusi: boolean;
};

export type VoteResult = { voted: boolean; votes: number };

export interface IForumRepository {
  addComment(data: AddForumCommentDTO): Promise<ForumComment>;
  findCommentContext(id: string): Promise<ForumCommentContext | null>;
  listComments(ticketId: string, viewerId: string): Promise<ForumCommentDTO[]>;
  setSolution(commentId: string, solusi: boolean): Promise<void>;
  toggleCommentVote(userId: string, commentId: string): Promise<VoteResult>;
  toggleThreadVote(userId: string, ticketId: string): Promise<VoteResult>;
}

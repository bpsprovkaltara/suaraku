import { ForumComment } from "@/core/entities/ForumComment";
import type {
  AddForumCommentDTO,
  ForumCommentContext,
  ForumCommentDTO,
  IForumRepository,
  VoteResult,
} from "@/core/repositories/IForumRepository";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaForumRepository implements IForumRepository {
  async addComment(data: AddForumCommentDTO): Promise<ForumComment> {
    const row = await prisma.forumComment.create({
      data: { aspirasiId: data.aspirasiId, userId: data.userId, teks: data.teks },
    });
    return ForumComment.create({
      id: row.id,
      teks: row.teks,
      solusi: row.solusi,
      aspirasiId: row.aspirasiId,
      userId: row.userId,
      createdAt: row.createdAt,
    });
  }

  async findCommentContext(id: string): Promise<ForumCommentContext | null> {
    const row = await prisma.forumComment.findUnique({
      where: { id },
      select: { id: true, aspirasiId: true, userId: true, solusi: true },
    });
    return row;
  }

  async listComments(aspirasiId: string, viewerId: string): Promise<ForumCommentDTO[]> {
    const rows = await prisma.forumComment.findMany({
      where: { aspirasiId },
      orderBy: [{ solusi: "desc" }, { createdAt: "asc" }],
      select: {
        id: true,
        teks: true,
        solusi: true,
        createdAt: true,
        user: { select: { nama: true, inisial: true } },
        _count: { select: { votes: true } },
        votes: { where: { userId: viewerId }, select: { id: true } },
      },
    });
    return rows.map((c) => ({
      id: c.id,
      teks: c.teks,
      solusi: c.solusi,
      createdAt: c.createdAt.toISOString(),
      author: { nama: c.user.nama, inisial: c.user.inisial },
      votes: c._count.votes,
      hasVoted: c.votes.length > 0,
    }));
  }

  async setSolution(commentId: string, solusi: boolean): Promise<void> {
    await prisma.forumComment.update({ where: { id: commentId }, data: { solusi } });
  }

  async toggleCommentVote(userId: string, commentId: string): Promise<VoteResult> {
    const existing = await prisma.forumVote.findFirst({ where: { userId, commentId } });
    if (existing) {
      await prisma.forumVote.delete({ where: { id: existing.id } });
    } else {
      await prisma.forumVote.create({ data: { userId, commentId } });
    }
    const votes = await prisma.forumVote.count({ where: { commentId } });
    return { voted: !existing, votes };
  }

  async toggleThreadVote(userId: string, aspirasiId: string): Promise<VoteResult> {
    const existing = await prisma.forumVote.findFirst({ where: { userId, aspirasiId } });
    if (existing) {
      await prisma.forumVote.delete({ where: { id: existing.id } });
    } else {
      await prisma.forumVote.create({ data: { userId, aspirasiId } });
    }
    const votes = await prisma.forumVote.count({ where: { aspirasiId } });
    return { voted: !existing, votes };
  }
}

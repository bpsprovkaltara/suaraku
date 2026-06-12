import { z } from "zod";

export const addForumCommentSchema = z.object({
  teks: z.string().trim().min(1, "Komentar tidak boleh kosong.").max(4000),
});

export const markSolutionSchema = z.object({
  solusi: z.boolean(),
});

export type AddForumCommentInput = z.infer<typeof addForumCommentSchema>;

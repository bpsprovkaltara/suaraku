import { z } from "zod";

export const createKbArticleSchema = z.object({
  pertanyaan: z.string().trim().min(5).max(300),
  jawaban: z.string().trim().min(5).max(8000),
  tag: z.string().trim().max(60).nullish(),
  populer: z.boolean().optional(),
  kategoriId: z.string().trim().min(1, "Pilih kategori."),
});

export const updateKbArticleSchema = createKbArticleSchema.partial();

export type CreateKbArticleInput = z.infer<typeof createKbArticleSchema>;
export type UpdateKbArticleInput = z.infer<typeof updateKbArticleSchema>;

import { z } from "zod";

export const createAnonFeedbackSchema = z.object({
  isi: z.string().trim().min(5, "Masukan minimal 5 karakter.").max(4000),
  kategoriBebas: z.string().trim().max(80).nullish(),
});

export type CreateAnonFeedbackInput = z.infer<typeof createAnonFeedbackSchema>;

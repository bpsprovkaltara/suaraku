import { z } from "zod";

export const createAspirasiSchema = z.object({
  judul: z.string().trim().min(5, "Judul minimal 5 karakter.").max(160),
  deskripsi: z.string().trim().min(15, "Deskripsi minimal 15 karakter.").max(4000),
  lokasi: z.string().trim().max(160).nullish(),
});

export const updateAspirasiSchema = createAspirasiSchema;

export const listAspirasiQuerySchema = z.object({
  q: z.string().trim().max(160).optional(),
  page: z.coerce.number().int().min(1).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  sort: z.enum(["terpopuler", "terbaru"]).optional(),
  range: z.enum(["7", "30", "90"]).optional(),
});

export type CreateAspirasiInput = z.infer<typeof createAspirasiSchema>;
export type UpdateAspirasiInput = z.infer<typeof updateAspirasiSchema>;

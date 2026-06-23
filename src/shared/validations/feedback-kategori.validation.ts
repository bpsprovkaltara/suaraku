import { z } from "zod";

export const createFeedbackKategoriSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9-]+$/, "Slug hanya huruf kecil, angka, dan tanda hubung."),
  label: z.string().trim().min(1).max(80),
  deskripsi: z.string().trim().max(400).nullish(),
  icon: z.string().trim().max(40).nullish(),
  aktif: z.boolean().optional(),
});

export const updateFeedbackKategoriSchema = createFeedbackKategoriSchema.partial();

export type CreateFeedbackKategoriInput = z.infer<typeof createFeedbackKategoriSchema>;
export type UpdateFeedbackKategoriInput = z.infer<typeof updateFeedbackKategoriSchema>;

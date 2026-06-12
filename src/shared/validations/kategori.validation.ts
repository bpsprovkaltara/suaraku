import { z } from "zod";

export const createKategoriSchema = z.object({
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
  bidangId: z.string().trim().min(1, "Pilih bidang penanggung jawab."),
});

export const updateKategoriSchema = createKategoriSchema.partial();

export type CreateKategoriInput = z.infer<typeof createKategoriSchema>;
export type UpdateKategoriInput = z.infer<typeof updateKategoriSchema>;

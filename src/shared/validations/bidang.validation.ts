import { z } from "zod";

const hsl = z
  .string()
  .trim()
  .regex(/^\d{1,3}\s+\d{1,3}%\s+\d{1,3}%$/, 'Warna harus format HSL "H S% L%".');

export const createBidangSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9-]+$/, "Slug hanya huruf kecil, angka, dan tanda hubung."),
  label: z.string().trim().min(1).max(80),
  namaLengkap: z.string().trim().min(1).max(160),
  color: hsl,
});

export const updateBidangSchema = createBidangSchema.partial();

export const bidangFilterSchema = z.object({
  search: z.string().trim().optional(),
});

export type CreateBidangInput = z.infer<typeof createBidangSchema>;
export type UpdateBidangInput = z.infer<typeof updateBidangSchema>;

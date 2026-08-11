import { z } from "zod";

// Pencarian global topbar: query string opsional + clamp jumlah hasil per modul.
export const searchQuerySchema = z.object({
  q: z.string().trim().min(1, "Kata kunci wajib diisi.").max(100),
  limit: z.coerce.number().int().min(1).max(20).optional(),
});

export type SearchQueryInput = z.infer<typeof searchQuerySchema>;

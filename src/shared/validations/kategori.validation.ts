import { z } from "zod";

import { SLA_JAM_MAKS } from "@/core/services/tickets/sla-policy";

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
  slaJam: z
    .number()
    .int("Target SLA harus bilangan bulat (jam).")
    .min(1, "Target SLA minimal 1 jam.")
    .max(SLA_JAM_MAKS, `Target SLA maksimal ${SLA_JAM_MAKS} jam (90 hari).`)
    .nullish(),
  bidangId: z.string().trim().min(1, "Pilih bidang penanggung jawab."),
});

export const updateKategoriSchema = createKategoriSchema.partial();

export type CreateKategoriInput = z.infer<typeof createKategoriSchema>;
export type UpdateKategoriInput = z.infer<typeof updateKategoriSchema>;

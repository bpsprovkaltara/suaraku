import { z } from "zod";

// Sama seperti nomorWaSchema di user.validation.ts: 08…, 62…, atau +62….
const nomorWaSchema = z
  .string()
  .trim()
  .min(1, "Nomor WhatsApp wajib diisi.")
  .regex(/^(\+?62|0)\d{7,13}$/, "Format nomor WhatsApp tidak valid.");

export const registrasiSchema = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi.").max(120),
  email: z.string().trim().pipe(z.email("Format email tidak valid.")),
  nomorWa: nomorWaSchema,
  nip: z.string().trim().max(40).nullish(),
  nipBps: z.string().trim().max(40).nullish(),
});

export type RegistrasiInput = z.infer<typeof registrasiSchema>;

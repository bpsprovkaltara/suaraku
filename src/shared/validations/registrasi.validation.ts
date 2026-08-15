import { z } from "zod";

// Sama seperti nomorWaSchema di user.validation.ts: 08…, 62…, atau +62….
const nomorWaSchema = z
  .string()
  .trim()
  .min(1, "Nomor WhatsApp wajib diisi.")
  .regex(/^(\+?62|0)\d{7,13}$/, "Format nomor WhatsApp tidak valid.");

// Sama seperti jenisKelaminEnum di user.validation.ts.
const jenisKelaminEnum = z.enum(["LAKI_LAKI", "PEREMPUAN"]);

export const registrasiSchema = z.object({
  nama: z.string().trim().min(1, "Nama wajib diisi.").max(120),
  email: z.string().trim().pipe(z.email("Format email tidak valid.")),
  nomorWa: nomorWaSchema,
  jenisKelamin: jenisKelaminEnum,
});

export type RegistrasiInput = z.infer<typeof registrasiSchema>;

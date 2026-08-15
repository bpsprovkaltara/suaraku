import { z } from "zod";

const roleEnum = z.enum(["PEGAWAI", "ADMIN", "SUPERADMIN", "PIMPINAN"]);
const jenisKelaminEnum = z.enum(["LAKI_LAKI", "PEREMPUAN"]);

// Wajib diisi. Nomor WhatsApp Indonesia: 08…, 62…, atau +62….
const nipSchema = z.string().trim().min(1, "NIP wajib diisi.").max(40);
const nipBpsSchema = z.string().trim().min(1, "NIP BPS wajib diisi.").max(40);
const nomorWaSchema = z
  .string()
  .trim()
  .min(1, "Nomor WhatsApp wajib diisi.")
  .regex(/^(\+?62|0)\d{7,13}$/, "Format nomor WhatsApp tidak valid.");

export const createUserSchema = z.object({
  nama: z.string().trim().min(1).max(120),
  nip: nipSchema,
  nipBps: nipBpsSchema,
  username: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username hanya huruf, angka, titik, dan tanda hubung."),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(72),
  roles: z.array(roleEnum).min(1, "Pengguna harus memiliki minimal satu peran."),
  inisial: z.string().trim().max(4).nullish(),
  unitKerja: z.string().trim().max(120).nullish(),
  nomorWa: nomorWaSchema,
  bidangId: z.string().trim().min(1).nullish(),
  jenisKelamin: jenisKelaminEnum,
});

export const updateUserSchema = z.object({
  nama: z.string().trim().min(1).max(120).optional(),
  nip: nipSchema.optional(),
  nipBps: nipBpsSchema.optional(),
  password: z.string().min(8).max(72).optional(),
  roles: z.array(roleEnum).min(1, "Pengguna harus memiliki minimal satu peran.").optional(),
  inisial: z.string().trim().max(4).nullish(),
  unitKerja: z.string().trim().max(120).nullish(),
  nomorWa: nomorWaSchema.optional(),
  bidangId: z.string().trim().min(1).nullish(),
  aktif: z.boolean().optional(),
  jenisKelamin: jenisKelaminEnum.nullish(),
});

export const userFilterSchema = z.object({
  role: roleEnum.optional(),
  bidangId: z.string().optional(),
  aktif: z.coerce.boolean().optional(),
  search: z.string().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Kata sandi saat ini wajib diisi."),
  newPassword: z.string().min(8, "Kata sandi minimal 8 karakter.").max(72),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

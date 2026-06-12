import { z } from "zod";

const roleEnum = z.enum(["PEGAWAI", "ADMIN", "SUPERADMIN", "PIMPINAN"]);

export const createUserSchema = z.object({
  nama: z.string().trim().min(1).max(120),
  nip: z.string().trim().max(40).nullish(),
  username: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username hanya huruf, angka, titik, dan tanda hubung."),
  password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(72),
  role: roleEnum,
  inisial: z.string().trim().max(4).nullish(),
  unitKerja: z.string().trim().max(120).nullish(),
  bidangId: z.string().trim().min(1).nullish(),
});

export const updateUserSchema = z.object({
  nama: z.string().trim().min(1).max(120).optional(),
  nip: z.string().trim().max(40).nullish(),
  password: z.string().min(8).max(72).optional(),
  role: roleEnum.optional(),
  inisial: z.string().trim().max(4).nullish(),
  unitKerja: z.string().trim().max(120).nullish(),
  bidangId: z.string().trim().min(1).nullish(),
  aktif: z.boolean().optional(),
});

export const userFilterSchema = z.object({
  role: roleEnum.optional(),
  bidangId: z.string().optional(),
  aktif: z.coerce.boolean().optional(),
  search: z.string().optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;

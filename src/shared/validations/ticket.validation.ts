import { z } from "zod";

export const createTicketSchema = z.object({
  judul: z.string().trim().min(5, "Judul minimal 5 karakter.").max(160),
  deskripsi: z.string().trim().min(15, "Deskripsi minimal 15 karakter.").max(4000),
  kategoriSlug: z.string().trim().min(1, "Pilih kategori."),
  prioritas: z.enum(["RENDAH", "SEDANG", "TINGGI", "KRITIS"]),
  lokasi: z.string().trim().max(160).nullish(),
});

export const updateTicketSchema = z.object({
  judul: z.string().trim().min(5, "Judul minimal 5 karakter.").max(160),
  deskripsi: z.string().trim().min(15, "Deskripsi minimal 15 karakter.").max(4000),
  prioritas: z.enum(["RENDAH", "SEDANG", "TINGGI", "KRITIS"]),
  lokasi: z.string().trim().max(160).nullish(),
});

export const changeStatusSchema = z.object({
  status: z.enum(["BARU", "DIPROSES", "TERTUNDA", "SELESAI", "DITUTUP"]),
});

export const assignTicketSchema = z.object({
  assigneeId: z.string().trim().min(1, "Pilih penerima tugas."),
});

export const replySchema = z.object({
  teks: z.string().trim().min(1, "Balasan tidak boleh kosong.").max(4000),
});

export const closeTicketSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  ulasan: z.string().trim().max(2000).nullish(),
});

export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type UpdateTicketInput = z.infer<typeof updateTicketSchema>;

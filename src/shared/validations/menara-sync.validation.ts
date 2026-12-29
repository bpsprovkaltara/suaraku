import { z } from "zod";

// Strict: badan request tak boleh menyelundupkan field profil atau override lain.
// Snapshot live wajib `confirm` eksplisit karena dapat membuat maupun
// menonaktifkan banyak akun sekaligus.
export const menaraSyncRequestSchema = z.union([
  z.object({ mode: z.literal("incremental") }).strict(),
  z.object({ mode: z.literal("snapshot"), dryRun: z.literal(true) }).strict(),
  z.object({ mode: z.literal("snapshot"), confirm: z.literal(true) }).strict(),
]);

// Cron hanya menerima dua mode; snapshot terjadwal menyelesaikan konflik yang
// penyebabnya diperbaiki di Suaraku, karena event lamanya tak dikirim ulang.
export const menaraCronQuerySchema = z.object({
  mode: z.enum(["incremental", "snapshot"]).default("incremental"),
});

export type MenaraSyncRequest = z.infer<typeof menaraSyncRequestSchema>;

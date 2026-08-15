// Domain enums — mirror the Prisma schema but defined here so core depends on
// nothing generated. Values are identical strings, so the infrastructure layer
// casts between these and the Prisma enums for free (structurally assignable).

export const Role = {
  PEGAWAI: "PEGAWAI",
  ADMIN: "ADMIN",
  SUPERADMIN: "SUPERADMIN",
  PIMPINAN: "PIMPINAN",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const TicketStatus = {
  BARU: "BARU",
  DIPROSES: "DIPROSES",
  TERTUNDA: "TERTUNDA",
  SELESAI: "SELESAI",
  DITUTUP: "DITUTUP",
} as const;
export type TicketStatus = (typeof TicketStatus)[keyof typeof TicketStatus];

export const Priority = {
  RENDAH: "RENDAH",
  SEDANG: "SEDANG",
  TINGGI: "TINGGI",
  KRITIS: "KRITIS",
} as const;
export type Priority = (typeof Priority)[keyof typeof Priority];

export const TicketEventType = {
  BUAT: "BUAT",
  STATUS: "STATUS",
  KOMENTAR: "KOMENTAR",
  TUTUP: "TUTUP",
} as const;
export type TicketEventType = (typeof TicketEventType)[keyof typeof TicketEventType];

export const NotifEvent = {
  TIKET_BARU: "TIKET_BARU",
  PERUBAHAN_STATUS: "PERUBAHAN_STATUS",
  TIKET_SELESAI: "TIKET_SELESAI",
  SLA_TERLAMPAUI: "SLA_TERLAMPAUI",
  ANON_MASUK: "ANON_MASUK",
} as const;
export type NotifEvent = (typeof NotifEvent)[keyof typeof NotifEvent];

export const WaStatus = {
  QUEUED: "QUEUED",
  SENT: "SENT",
  FAILED: "FAILED",
  EXPIRED: "EXPIRED",
} as const;
export type WaStatus = (typeof WaStatus)[keyof typeof WaStatus];

// Data lokal Suaraku murni — Menara tidak menyediakan atribut ini.
export const JenisKelamin = {
  LAKI_LAKI: "LAKI_LAKI",
  PEREMPUAN: "PEREMPUAN",
} as const;
export type JenisKelamin = (typeof JenisKelamin)[keyof typeof JenisKelamin];

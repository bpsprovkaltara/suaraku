import type { Priority, TicketStatus } from "@/generated/prisma/client";

// Ticket lifecycle colours/labels — ported from ui_kits/ticketing data.jsx,
// rekeyed to the Prisma enums. HSL strings feed inline styles in the atoms.
export const STATUS_CONFIG: Record<
  TicketStatus,
  { label: string; hsl: string; desc: string }
> = {
  BARU: { label: "Baru", hsl: "35 93% 54%", desc: "Menunggu ditinjau admin" },
  DIPROSES: { label: "Diproses", hsl: "214 89% 45%", desc: "Sedang dikerjakan" },
  TERTUNDA: { label: "Tertunda", hsl: "215 16% 47%", desc: "Menunggu informasi tambahan" },
  SELESAI: { label: "Selesai", hsl: "160 84% 39%", desc: "Terselesaikan, menunggu konfirmasi" },
  DITUTUP: { label: "Ditutup", hsl: "215 32% 38%", desc: "Selesai & dikonfirmasi pelapor" },
};

export const PRIORITY_CONFIG: Record<Priority, { label: string; hsl: string }> = {
  RENDAH: { label: "Rendah", hsl: "215 16% 47%" },
  SEDANG: { label: "Sedang", hsl: "214 89% 45%" },
  TINGGI: { label: "Tinggi", hsl: "32 95% 44%" },
  KRITIS: { label: "Kritis", hsl: "0 72% 51%" },
};

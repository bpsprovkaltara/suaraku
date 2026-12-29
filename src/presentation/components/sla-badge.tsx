import type { TicketStatus } from "@/core/entities/enums";
import type { TicketSlaDTO } from "@/core/repositories/ITicketRepository";
import { sisaMs, statusSla, type SlaStatus, type TicketSla } from "@/core/services/tickets/sla-policy";
import { StatusBadge } from "@/presentation/components/ui/status-badge";

const TONE: Record<SlaStatus, string> = {
  AMAN: "214 89% 45%",
  MENDEKATI: "32 95% 44%",
  TERLAMPAUI: "0 72% 51%",
  DIJEDA: "215 16% 47%",
  TERPENUHI: "160 84% 39%",
  TERLAMBAT: "0 72% 51%",
};

export function toTicketSla(dto: TicketSlaDTO): TicketSla {
  return {
    mulaiAt: new Date(dto.mulaiAt),
    tenggatAt: new Date(dto.tenggatAt),
    tertundaSejak: dto.tertundaSejak ? new Date(dto.tertundaSejak) : null,
    diselesaikanAt: dto.diselesaikanAt ? new Date(dto.diselesaikanAt) : null,
  };
}

/** "35 menit", "5 jam", "3 hari" — dibulatkan ke bawah (satuan penuh yang sudah/masih tersisa). */
export function labelSelisih(ms: number): string {
  const menit = Math.max(1, Math.floor(Math.abs(ms) / 60_000));
  if (menit < 60) return `${menit} menit`;
  const jam = Math.floor(menit / 60);
  if (jam < 48) return `${jam} jam`;
  return `${Math.floor(jam / 24)} hari`;
}

export function slaLabel(status: TicketStatus, sla: TicketSla, now: Date): { status: SlaStatus; label: string } {
  const s = statusSla(status, sla, now);
  const sisa = sisaMs(status, sla, now);
  switch (s) {
    case "AMAN":
    case "MENDEKATI":
      return { status: s, label: `Sisa ${labelSelisih(sisa)}` };
    case "TERLAMPAUI":
      return { status: s, label: `Lewat ${labelSelisih(sisa)}` };
    case "DIJEDA":
      return { status: s, label: `Dijeda · sisa ${labelSelisih(sisa)}` };
    case "TERPENUHI":
      return { status: s, label: "Tepat waktu" };
    case "TERLAMBAT":
      return { status: s, label: "Melewati tenggat" };
  }
}

/**
 * Lencana SLA tiket. `onlyAttention` menampilkan lencana hanya bila perlu
 * perhatian (mendekati atau lewat tenggat) — untuk daftar yang padat.
 */
export function SlaBadge({
  status,
  sla,
  now = new Date(),
  onlyAttention = false,
}: {
  status: TicketStatus;
  sla: TicketSlaDTO | null;
  now?: Date;
  onlyAttention?: boolean;
}) {
  if (!sla) return null;
  const { status: s, label } = slaLabel(status, toTicketSla(sla), now);
  if (onlyAttention && s !== "MENDEKATI" && s !== "TERLAMPAUI") return null;
  return (
    <StatusBadge
      tone={TONE[s]}
      className="px-2 py-0.5 text-[11px]"
      data-sla={s}
      title={s === "TERLAMPAUI" || s === "TERLAMBAT" ? "Melewati target penyelesaian (SLA)" : "Target penyelesaian (SLA)"}
    >
      {label}
    </StatusBadge>
  );
}

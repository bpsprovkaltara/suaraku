"use client";

import { STATUS_CONFIG } from "@/application/tickets/status";
import type { InboxStats } from "@/core/repositories/ITicketRepository";
import { Button } from "@/presentation/components/ui/button";
import type { InboxFilter } from "@/presentation/hooks/use-tickets";
import { cn } from "@/presentation/lib/utils";

type Counts = InboxStats & { terbuka: number };

type Scope = {
  id: string;
  label: string;
  /** Warna titik; kosong bila cakupannya bukan satu status. */
  hsl?: string;
  filter: Pick<InboxFilter, "status" | "statusNot" | "assignee">;
  count: (counts: Counts) => number;
};

/** Tiap angka menghitung persis tiket yang tampil di tabel bila cakupannya dipilih. */
export const INBOX_SCOPES = [
  { id: "terbuka", label: "Terbuka", filter: { statusNot: "DITUTUP" }, count: (c) => c.terbuka },
  { id: "baru", label: "Baru", hsl: STATUS_CONFIG.BARU.hsl, filter: { status: "BARU" }, count: (c) => c.baru },
  { id: "diproses", label: "Diproses", hsl: STATUS_CONFIG.DIPROSES.hsl, filter: { status: "DIPROSES" }, count: (c) => c.diproses },
  { id: "belumDitugaskan", label: "Belum ditugaskan", filter: { statusNot: "DITUTUP", assignee: "none" }, count: (c) => c.belumDitugaskan },
  { id: "selesai", label: "Selesai", hsl: STATUS_CONFIG.SELESAI.hsl, filter: { status: "SELESAI" }, count: (c) => c.selesai - c.ditutup },
  { id: "ditutup", label: "Ditutup", hsl: STATUS_CONFIG.DITUTUP.hsl, filter: { status: "DITUTUP" }, count: (c) => c.ditutup },
] as const satisfies readonly Scope[];

export type InboxScopeId = (typeof INBOX_SCOPES)[number]["id"];

/** Cakupan Kotak Masuk beserta jumlah tiketnya, sebaris di toolbar daftar. */
export function InboxScope({
  counts,
  active,
  onSelect,
}: {
  /** Kosong selama dimuat. */
  counts: Counts | undefined;
  active: InboxScopeId;
  onSelect: (id: InboxScopeId) => void;
}) {
  return (
    <div role="group" aria-label="Cakupan tiket" className="flex w-max items-center gap-1">
      {INBOX_SCOPES.map((scope) => {
        const on = scope.id === active;
        return (
          <Button
            key={scope.id}
            type="button"
            size="sm"
            variant={on ? "nav" : "ghost"}
            aria-pressed={on}
            onClick={() => onSelect(scope.id)}
          >
            {"hsl" in scope ? (
              <span aria-hidden className="size-2 rounded-full" style={{ background: `hsl(${scope.hsl})` }} />
            ) : null}
            {scope.label}
            <span className={cn("tabular-nums", on ? "opacity-80" : "text-muted-foreground")}>
              {counts ? scope.count(counts).toLocaleString("id-ID") : "–"}
            </span>
          </Button>
        );
      })}
    </div>
  );
}

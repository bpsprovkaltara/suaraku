"use client";

import type { CSSProperties } from "react";

import { STATUS_CONFIG } from "@/application/tickets/status";
import type { InboxStats } from "@/core/repositories/ITicketRepository";

export type InboxSummaryFilter =
  | "semua"
  | "baru"
  | "diproses"
  | "belumDitugaskan"
  | "selesai";

type ItemId = Exclude<InboxSummaryFilter, "semua">;

type Item = {
  id: ItemId;
  label: string;
  hsl: string;
  /** Bukan status, tapi irisan lintas status: ditandai cincin, bukan titik. */
  irisan?: boolean;
};

export const INBOX_SUMMARY_ITEMS: readonly Item[] = [
  { id: "baru", label: "Baru", hsl: STATUS_CONFIG.BARU.hsl },
  { id: "diproses", label: "Diproses", hsl: STATUS_CONFIG.DIPROSES.hsl },
  { id: "belumDitugaskan", label: "Belum ditugaskan", hsl: "var(--content-primary)", irisan: true },
  { id: "selesai", label: "Selesai & ditutup", hsl: STATUS_CONFIG.SELESAI.hsl },
];

type Props = {
  stats: Pick<InboxStats, ItemId> | undefined;
  loading: boolean;
  active: InboxSummaryFilter;
  onToggle: (id: ItemId) => void;
};

/**
 * Ringkasan angka Kotak Masuk sebagai deret sebaris tanpa kartu.
 * Setiap angka sekaligus filter tabel; klik lagi untuk melepas.
 */
export function InboxSummary({ stats, loading, active, onToggle }: Props) {
  return (
    <div className="t-sumstrip" role="group" aria-label="Ringkasan tiket">
      {INBOX_SUMMARY_ITEMS.map((item) => {
        const on = active === item.id;
        const value = loading || !stats ? "–" : String(stats[item.id] ?? 0);
        return (
          <button
            key={item.id}
            type="button"
            className={`t-sumstrip__item${on ? " is-active" : ""}`}
            aria-pressed={on}
            onClick={() => onToggle(item.id)}
            style={{ "--sum-tone": `hsl(${item.hsl})` } as CSSProperties}
          >
            <span className="t-sumstrip__label">
              <span className={item.irisan ? "t-sum-ring" : "t-sum-dot"} aria-hidden="true" />
              {item.label}
            </span>
            <span className="t-sumstrip__value">{value}</span>
          </button>
        );
      })}
    </div>
  );
}

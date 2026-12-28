"use client";

import type { CSSProperties } from "react";

import { STATUS_CONFIG } from "@/application/tickets/status";
import type { TicketStats } from "@/presentation/hooks/use-tickets";

export type InboxSummaryFilter =
  | "semua"
  | "baru"
  | "diproses"
  | "belumDitugaskan"
  | "selesai";

export type InboxSummaryVariant = "garis" | "kalimat" | "bilah";

type Item = {
  id: Exclude<InboxSummaryFilter, "semua">;
  label: string;
  hsl: string;
  /** Bukan status, tapi irisan lintas status (penanda cincin, bukan titik). */
  irisan?: boolean;
};

const ITEMS: Item[] = [
  { id: "baru", label: "Baru", hsl: STATUS_CONFIG.BARU.hsl },
  { id: "diproses", label: "Diproses", hsl: STATUS_CONFIG.DIPROSES.hsl },
  { id: "belumDitugaskan", label: "Belum ditugaskan", hsl: "var(--content-primary)", irisan: true },
  { id: "selesai", label: "Selesai & ditutup", hsl: STATUS_CONFIG.SELESAI.hsl },
];

const warna = (hsl: string) => `hsl(${hsl})`;

type Props = {
  variant: InboxSummaryVariant;
  stats: TicketStats | undefined;
  loading: boolean;
  active: InboxSummaryFilter;
  onToggle: (id: Exclude<InboxSummaryFilter, "semua">) => void;
};

function angka(stats: TicketStats | undefined, loading: boolean, id: Item["id"]): string {
  if (loading || !stats) return "–";
  return String(stats[id] ?? 0);
}

/** Ringkasan angka Kotak Masuk; setiap angka sekaligus filter tabel (klik lagi untuk melepas). */
export function InboxSummary(props: Props) {
  if (props.variant === "kalimat") return <SummarySentence {...props} />;
  if (props.variant === "bilah") return <SummaryBar {...props} />;
  return <SummaryStrip {...props} />;
}

function SummaryStrip({ stats, loading, active, onToggle }: Props) {
  return (
    <div className="t-sumstrip" role="group" aria-label="Ringkasan tiket">
      {ITEMS.map((item) => {
        const on = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`t-sumstrip__item${on ? " is-active" : ""}`}
            aria-pressed={on}
            onClick={() => onToggle(item.id)}
            style={{ "--sum-tone": warna(item.hsl) } as CSSProperties}
          >
            <span className="t-sumstrip__label">
              <span className={item.irisan ? "t-sum-ring" : "t-sum-dot"} aria-hidden="true" />
              {item.label}
            </span>
            <span className="t-sumstrip__value">{angka(stats, loading, item.id)}</span>
          </button>
        );
      })}
    </div>
  );
}

function SummarySentence({ stats, loading, active, onToggle }: Props) {
  const link = (id: Item["id"], teks: string) => {
    const on = active === id;
    return (
      <button
        type="button"
        className={`t-sumtext__link${on ? " is-active" : ""}`}
        aria-pressed={on}
        onClick={() => onToggle(id)}
      >
        <strong>{angka(stats, loading, id)}</strong> {teks}
      </button>
    );
  };
  return (
    <p className="t-sumtext">
      {link("baru", "tiket baru")} perlu ditinjau, {link("diproses", "sedang diproses")}, dan{" "}
      {link("belumDitugaskan", "belum ditugaskan")}.{" "}
      <span className="t-sumtext__muted">{link("selesai", "sudah selesai")}.</span>
    </p>
  );
}

function SummaryBar({ stats, loading, active, onToggle }: Props) {
  const baru = stats?.baru ?? 0;
  const diproses = stats?.diproses ?? 0;
  const tertunda = stats?.tertunda ?? 0;
  const selesai = stats?.selesai ?? 0;
  const total = baru + diproses + tertunda + selesai;
  const segmen = [
    { key: "baru", n: baru, hsl: STATUS_CONFIG.BARU.hsl },
    { key: "diproses", n: diproses, hsl: STATUS_CONFIG.DIPROSES.hsl },
    { key: "tertunda", n: tertunda, hsl: STATUS_CONFIG.TERTUNDA.hsl },
    { key: "selesai", n: selesai, hsl: STATUS_CONFIG.SELESAI.hsl },
  ].filter((s) => s.n > 0);

  return (
    <div className="t-sumbar">
      <div className="t-sumbar__head">
        <span className="t-sumbar__total">{loading ? "–" : total}</span>
        <span className="t-sumbar__caption">tiket tercatat</span>
      </div>
      <div className="t-sumbar__track" aria-hidden="true">
        {total > 0 &&
          segmen.map((s) => (
            <span
              key={s.key}
              className="t-sumbar__seg"
              style={{ flexGrow: s.n, background: `hsl(${s.hsl})` }}
            />
          ))}
      </div>
      <div className="t-sumbar__legend" role="group" aria-label="Ringkasan tiket">
        {ITEMS.map((item) => {
          const on = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`t-sumbar__key${on ? " is-active" : ""}`}
              aria-pressed={on}
              onClick={() => onToggle(item.id)}
              style={{ "--sum-tone": warna(item.hsl) } as CSSProperties}
            >
              <span className={item.irisan ? "t-sum-ring" : "t-sum-dot"} aria-hidden="true" />
              {item.label}
              <span className="t-sumbar__n">{angka(stats, loading, item.id)}</span>
            </button>
          );
        })}
        {tertunda > 0 && (
          <span className="t-sumbar__key is-static">
            <span
              className="t-sum-dot"
              aria-hidden="true"
              style={{ "--sum-tone": `hsl(${STATUS_CONFIG.TERTUNDA.hsl})` } as CSSProperties}
            />
            Tertunda
            <span className="t-sumbar__n">{tertunda}</span>
          </span>
        )}
      </div>
    </div>
  );
}

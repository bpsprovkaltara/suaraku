"use client";

import { KpiCard } from "@/presentation/components/ui/kpi-card";

import { STATUS_CONFIG } from "@/application/tickets/status";
import type { AnalyticsOverview } from "@/core/repositories/ITicketRepository";
import { Icon } from "@/presentation/components/icon";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/presentation/components/ui/table";
import { FadeIn } from "@/presentation/components/fade-in";
import { PageSkeleton } from "@/presentation/components/patterns/page-skeleton";
import { Avatar, Stars, TCat } from "@/presentation/components/ticket-atoms";
import { useServiceAnalytics } from "@/presentation/hooks/use-tickets";

function fmt(n: number): string {
  return new Intl.NumberFormat("id-ID").format(n);
}

function fmtDec(n: number): string {
  return String(n).replace(".", ",");
}

// Round a raw maximum up to a clean axis bound (1, 2, 5, 10, 20, 50, …).
function niceCeil(v: number): number {
  if (v <= 1) return 1;
  const mag = Math.pow(10, Math.floor(Math.log10(v)));
  const norm = v / mag;
  const nice = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return nice * mag;
}

// ── Panel 1 – Tren Volume Tiket ─────────────────────────────────────────────
function VolumeChart({ data }: { data: AnalyticsOverview["bulanan"] }) {
  const n = data.length;
  const peak = Math.max(...data.map((d) => Math.max(d.masuk, d.selesai)), 1);
  const axisMax = niceCeil(peak);
  const totalMasuk = data.reduce((s, d) => s + d.masuk, 0);
  const totalSelesai = data.reduce((s, d) => s + d.selesai, 0);

  const TOP = 6; // viewBox headroom so the peak never touches the top edge
  const px = (i: number) => (n <= 1 ? 50 : ((i + 0.5) / n) * 100);
  const py = (v: number) => TOP + (1 - v / axisMax) * (100 - TOP);

  const line = (key: "masuk" | "selesai") =>
    data.map((d, i) => `${i === 0 ? "M" : "L"}${px(i)},${py(d[key])}`).join(" ");
  const area = (key: "masuk" | "selesai") =>
    `${line(key)} L${px(n - 1)},100 L${px(0)},100 Z`;

  const ticks = [axisMax, axisMax / 2, 0];
  const series = [
    { key: "masuk" as const, color: "var(--brand-primary)", grad: "lcMasuk" },
    { key: "selesai" as const, color: "var(--feedback-success)", grad: "lcSelesai" },
  ];

  return (
    <div className="t-panel t-panel--chart">
      <div className="t-panel__head">
        <div>
          <div className="t-panel__title">Tren Volume Tiket</div>
          <div
            className="t-hbar__val"
            style={{
              fontWeight: 400,
              color: "hsl(var(--content-tertiary))",
              fontFamily: "var(--font-sans)",
              fontSize: 11.5,
              marginTop: 2,
            }}
          >
            12 bulan terakhir
          </div>
        </div>
        <div className="t-chartlegend">
          <span>
            <i style={{ background: "hsl(var(--brand-primary))" }}></i> Masuk{" "}
            <b style={{ color: "hsl(var(--content-primary))" }}>{fmt(totalMasuk)}</b>
          </span>
          <span>
            <i style={{ background: "hsl(var(--feedback-success))" }}></i> Selesai{" "}
            <b style={{ color: "hsl(var(--content-primary))" }}>{fmt(totalSelesai)}</b>
          </span>
        </div>
      </div>

      <div className="t-lc">
        <div className="t-lc__main">
          <div className="t-lc__gutter">
            {ticks.map((t) => (
              <span key={t} className="t-lc__ylabel" style={{ top: `${py(t)}%` }}>
                {fmt(Math.round(t))}
              </span>
            ))}
          </div>
          <div className="t-lc__area">
            <svg className="t-lc__svg" viewBox="0 0 100 100" preserveAspectRatio="none">
              <defs>
                {series.map((s) => (
                  <linearGradient key={s.grad} id={s.grad} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={`hsl(${s.color} / .18)`} />
                    <stop offset="100%" stopColor={`hsl(${s.color} / 0)`} />
                  </linearGradient>
                ))}
              </defs>
              {ticks.map((t) => (
                <line
                  key={t}
                  x1="0"
                  x2="100"
                  y1={py(t)}
                  y2={py(t)}
                  stroke="hsl(var(--border-subtle))"
                  strokeWidth="1"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {series.map((s) => (
                <path key={`a-${s.grad}`} d={area(s.key)} fill={`url(#${s.grad})`} />
              ))}
              {series.map((s) => (
                <path
                  key={`l-${s.grad}`}
                  d={line(s.key)}
                  fill="none"
                  stroke={`hsl(${s.color})`}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>
            {series.map((s) =>
              data.map((d, i) => (
                <span
                  key={`${s.grad}-${i}`}
                  className="t-lc__dot"
                  style={{
                    left: `${px(i)}%`,
                    top: `${py(d[s.key])}%`,
                    background: `hsl(${s.color})`,
                  }}
                />
              )),
            )}
            <div className="t-lc__hover">
              {data.map((d, i) => (
                <div
                  key={i}
                  className="t-lc__hovercol"
                  title={`${d.bln} — Masuk: ${d.masuk} · Selesai: ${d.selesai}`}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="t-lc__xaxis">
          <div className="t-lc__gutter" aria-hidden />
          <div className="t-lc__xlabels">
            {data.map((d, i) => (
              <span key={i}>{d.bln}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Panel 2 – Masalah Terbanyak ─────────────────────────────────────────────
export function CategoryChart({ data }: { data: AnalyticsOverview["kategori"] }) {
  const sorted = [...data].sort((a, b) => b.count - a.count);
  const max = sorted[0]?.count ?? 1;
  return (
    <div className="t-panel">
      <div className="t-panel__head">
        <div className="t-panel__title">Masalah Terbanyak</div>
      </div>
      <div style={{ padding: "16px 18px 18px" }}>
        {sorted.map((c) => (
          <div className="t-hbar" key={c.slug}>
            <div className="t-hbar__top">
              <span className="t-hbar__name">
                <TCat label={c.label} icon={c.icon} bidangColor={c.bidangColor} />
              </span>
              <span className="t-hbar__val">{c.count}</span>
            </div>
            <div className="t-hbar__track">
              <div
                className="t-hbar__fill"
                style={{
                  width: `${(c.count / max) * 100}%`,
                  background: `hsl(${c.bidangColor})`,
                }}
              ></div>
            </div>
          </div>
        ))}
        {sorted.length === 0 && (
          <p style={{ color: "hsl(var(--content-tertiary))", fontSize: 13 }}>
            Belum ada data kategori.
          </p>
        )}
      </div>
    </div>
  );
}

// ── Panel 3 – Kinerja Tim Admin ─────────────────────────────────────────────
export function AdminPerformance({
  data,
  label = "Kuartal berjalan",
}: {
  data: AnalyticsOverview["admin"];
  label?: string;
}) {
  return (
    <div className="t-panel">
      <div className="t-panel__head">
        <div className="t-panel__title">Kinerja Tim Admin</div>
        <div
          className="t-hbar__val"
          style={{
            fontWeight: 400,
            color: "hsl(var(--content-tertiary))",
            fontFamily: "var(--font-sans)",
            fontSize: 11.5,
          }}
        >
          {label}
        </div>
      </div>
      <Table className="t-mtable">
        <TableHeader>
          <TableRow>
            <TableHead>Admin</TableHead>
            <TableHead>Bidang</TableHead>
            <TableHead style={{ textAlign: "right" }}>Tiket Ditangani</TableHead>
            <TableHead style={{ textAlign: "right" }}>Rata-rata Waktu</TableHead>
            <TableHead style={{ textAlign: "right" }}>Rating</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((a, i) => (
            <TableRow key={i}>
              <TableCell>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Avatar inisial={a.inisial} nama={a.nama} color={a.bidangColor} size={28} />
                  <span style={{ fontWeight: 600 }}>{a.nama}</span>
                </div>
              </TableCell>
              <TableCell>
                <span
                  className="t-rolebadge"
                  style={{
                    background: `hsl(${a.bidangColor} / .12)`,
                    color: `hsl(${a.bidangColor})`,
                  }}
                >
                  {a.bidangLabel}
                </span>
              </TableCell>
              <TableCell
                style={{
                  textAlign: "right",
                  fontFamily: "var(--font-mono)",
                  fontWeight: 600,
                }}
              >
                {a.tiket}
              </TableCell>
              <TableCell
                style={{
                  textAlign: "right",
                  fontFamily: "var(--font-mono)",
                  color: "hsl(var(--content-secondary))",
                }}
              >
                {fmtDec(a.avgHari)} hari
              </TableCell>
              <TableCell style={{ textAlign: "right" }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Stars value={Math.round(a.rating)} size={13} />
                  <span
                    style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, fontWeight: 600 }}
                  >
                    {fmtDec(a.rating)}
                  </span>
                </div>
              </TableCell>
            </TableRow>
          ))}
          {data.length === 0 && (
            <TableRow>
              <TableCell
                colSpan={5}
                style={{ textAlign: "center", color: "hsl(var(--content-tertiary))", fontSize: 13 }}
              >
                Belum ada data admin.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}

// ── Panel 4 – Kepuasan Pegawai ──────────────────────────────────────────────
export function Satisfaction({
  kepuasan,
  avgKepuasan,
  jumlahPenilaian,
}: {
  kepuasan: AnalyticsOverview["kepuasan"];
  avgKepuasan: number;
  jumlahPenilaian: number;
}) {
  const max = Math.max(...kepuasan.map((x) => x.n), 1);
  return (
    <div className="t-panel">
      <div className="t-panel__head">
        <div className="t-panel__title">Kepuasan Pegawai</div>
        <div
          className="t-hbar__val"
          style={{
            fontWeight: 400,
            color: "hsl(var(--content-tertiary))",
            fontFamily: "var(--font-sans)",
            fontSize: 11.5,
          }}
        >
          {fmt(jumlahPenilaian)} penilaian
        </div>
      </div>
      <div style={{ padding: 18 }}>
        <div className="t-sat">
          <div className="t-sat__big">
            <b>{fmtDec(avgKepuasan)}</b>
            <Stars value={5} size={15} />
            <span>dari 5,0</span>
          </div>
          <div className="t-sat__bars">
            {kepuasan.map((row) => (
              <div className="t-sat__row" key={row.star}>
                <span className="t-sat__star">
                  {row.star}
                  <Icon
                    name="star"
                    size={11}
                    style={{ fill: "currentColor", color: "hsl(var(--amber-400))" }}
                  />
                </span>
                <span className="t-sat__track">
                  <span
                    className="t-sat__fill"
                    style={{ width: `${(row.n / max) * 100}%` }}
                  ></span>
                </span>
                <span className="t-sat__n">{row.n}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Panel 5 – Komposisi Status ──────────────────────────────────────────────
export function StatusDonut({
  data,
  label = "Sepanjang waktu",
}: {
  data: AnalyticsOverview["status"];
  label?: string;
}) {
  const total = data.reduce((s, x) => s + x.n, 0);
  const nonEmpty = data.filter((s) => s.n > 0);
  const stops = nonEmpty
    .map((s, i) => {
      const hsl = STATUS_CONFIG[s.status].hsl;
      const runningBefore = nonEmpty.slice(0, i).reduce((sum, x) => sum + x.n, 0);
      const runningAfter = runningBefore + s.n;
      const from = total > 0 ? (runningBefore / total) * 100 : 0;
      const to = total > 0 ? (runningAfter / total) * 100 : 0;
      return `hsl(${hsl}) ${from}% ${to}%`;
    })
    .join(", ");

  const gradient =
    stops.length > 0
      ? `conic-gradient(${stops})`
      : "conic-gradient(hsl(215 16% 47%) 0% 100%)";

  return (
    <div className="t-panel">
      <div className="t-panel__head">
        <div className="t-panel__title">Komposisi Status</div>
        <div
          className="t-hbar__val"
          style={{
            fontWeight: 400,
            color: "hsl(var(--content-tertiary))",
            fontFamily: "var(--font-sans)",
            fontSize: 11.5,
          }}
        >
          {label}
        </div>
      </div>
      <div style={{ padding: 18 }}>
        <div className="t-donut-wrap">
          <div className="t-donut" style={{ background: gradient }}>
            <div className="t-donut__hole">
              <b>{fmt(total)}</b>
              <span>total tiket</span>
            </div>
          </div>
          <div className="t-donut-legend">
            {data.map((s) => (
              <div key={s.status}>
                <i style={{ background: `hsl(${STATUS_CONFIG[s.status].hsl})` }}></i>
                {STATUS_CONFIG[s.status].label}
                <b>{total > 0 ? Math.round((s.n / total) * 100) : 0}%</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Root view ───────────────────────────────────────────────────────────────
export function AnalyticsView() {
  const { data, isLoading, isError } = useServiceAnalytics();

  if (isLoading) {
    return <PageSkeleton variant="cards" />;
  }

  if (isError || !data) {
    return <div className="t-panel" style={{ padding: 18 }}>Analitik tidak dapat dimuat.</div>;
  }

  const r = data.ringkasan;
  return (
    <FadeIn>
      <div className="t-pagehead">
        <h1>Analitik Layanan</h1>
        <p>Ikhtisar kinerja penanganan tiket dan kepuasan pegawai — Provinsi Kalimantan Utara.</p>
      </div>

      <div className="t-kpis">
        <KpiCard
          title="Total Tiket"
          value={fmt(r.total)}
          helper="Sepanjang waktu"
        />
        <KpiCard
          title="Tingkat Penyelesaian"
          value={`${r.selesaiPct}%`}
          helper="Selesai & ditutup"
        />
        <KpiCard
          title="Rata-rata Penyelesaian"
          value={`${fmtDec(r.avgHari)} hari`}
          helper="Dari buat hingga ditutup"
        />
        <KpiCard
          title="Kepuasan Pegawai"
          value={`${fmtDec(r.kepuasan)}/5`}
          helper={`${fmt(r.jumlahPenilaian)} penilaian`}
        />
      </div>

      <div className="t-an-grid t-an-2">
        <VolumeChart data={data.bulanan} />
        <CategoryChart data={data.kategori} />
      </div>

      <div className="t-an-grid">
        <AdminPerformance data={data.admin} />
      </div>

      <div className="t-an-grid t-an-2b">
        <Satisfaction
          kepuasan={data.kepuasan}
          avgKepuasan={r.kepuasan}
          jumlahPenilaian={r.jumlahPenilaian}
        />
        <StatusDonut data={data.status} />
      </div>
    </FadeIn>
  );
}

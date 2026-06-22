"use client";

import { KpiCard } from "@bpsprovkaltara/design-system";

import { STATUS_CONFIG } from "@/application/tickets/status";
import type { AnalyticsOverview } from "@/core/repositories/ITicketRepository";
import { Icon } from "@/presentation/components/icon";
import { KpiGridSkeleton } from "@/presentation/components/skeleton";
import { Avatar, Stars, TCat } from "@/presentation/components/ticket-atoms";
import { useServiceAnalytics } from "@/presentation/hooks/use-tickets";

function fmt(n: number): string {
  return new Intl.NumberFormat("id-ID").format(n);
}

function fmtDec(n: number): string {
  return String(n).replace(".", ",");
}

// ── Panel 1 – Tren Volume Tiket ─────────────────────────────────────────────
function VolumeChart({ data }: { data: AnalyticsOverview["bulanan"] }) {
  const max = Math.max(...data.map((d) => d.masuk), 1);
  return (
    <div className="t-panel">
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
            6 bulan terakhir
          </div>
        </div>
        <div className="t-chartlegend">
          <span>
            <i style={{ background: "hsl(var(--brand-primary))" }}></i> Masuk
          </span>
          <span>
            <i style={{ background: "hsl(var(--feedback-success))" }}></i> Selesai
          </span>
        </div>
      </div>
      <div style={{ padding: "8px 18px 18px" }}>
        <div className="t-vbars">
          {data.map((d, i) => (
            <div className="t-vbars__col" key={i}>
              <div className="t-vbars__pair">
                <div
                  className="t-vbars__bar"
                  title={`Masuk: ${d.masuk}`}
                  style={{
                    height: `${(d.masuk / max) * 100}%`,
                    background: "hsl(var(--brand-primary))",
                  }}
                ></div>
                <div
                  className="t-vbars__bar"
                  title={`Selesai: ${d.selesai}`}
                  style={{
                    height: `${(d.selesai / max) * 100}%`,
                    background: "hsl(var(--feedback-success))",
                  }}
                ></div>
              </div>
              <div className="t-vbars__lbl">{d.bln}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Panel 2 – Masalah Terbanyak ─────────────────────────────────────────────
function CategoryChart({ data }: { data: AnalyticsOverview["kategori"] }) {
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
function AdminPerformance({ data }: { data: AnalyticsOverview["admin"] }) {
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
          Kuartal berjalan
        </div>
      </div>
      <table className="t-mtable" style={{ border: "none", borderRadius: 0, boxShadow: "none" }}>
        <thead>
          <tr>
            <th>Admin</th>
            <th>Bidang</th>
            <th style={{ textAlign: "right" }}>Tiket Ditangani</th>
            <th style={{ textAlign: "right" }}>Rata-rata Waktu</th>
            <th style={{ textAlign: "right" }}>Rating</th>
          </tr>
        </thead>
        <tbody>
          {data.map((a, i) => (
            <tr key={i}>
              <td>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Avatar inisial={a.inisial} nama={a.nama} color={a.bidangColor} size={28} />
                  <span style={{ fontWeight: 600 }}>{a.nama}</span>
                </div>
              </td>
              <td>
                <span
                  className="t-rolebadge"
                  style={{
                    background: `hsl(${a.bidangColor} / .12)`,
                    color: `hsl(${a.bidangColor})`,
                  }}
                >
                  {a.bidangLabel}
                </span>
              </td>
              <td
                style={{
                  textAlign: "right",
                  fontFamily: "var(--font-mono)",
                  fontWeight: 600,
                }}
              >
                {a.tiket}
              </td>
              <td
                style={{
                  textAlign: "right",
                  fontFamily: "var(--font-mono)",
                  color: "hsl(var(--content-secondary))",
                }}
              >
                {fmtDec(a.avgHari)} hari
              </td>
              <td style={{ textAlign: "right" }}>
                <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Stars value={Math.round(a.rating)} size={13} />
                  <span
                    style={{ fontFamily: "var(--font-mono)", fontSize: 12.5, fontWeight: 600 }}
                  >
                    {fmtDec(a.rating)}
                  </span>
                </div>
              </td>
            </tr>
          ))}
          {data.length === 0 && (
            <tr>
              <td
                colSpan={5}
                style={{ textAlign: "center", color: "hsl(var(--content-tertiary))", fontSize: 13 }}
              >
                Belum ada data admin.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

// ── Panel 4 – Kepuasan Pegawai ──────────────────────────────────────────────
function Satisfaction({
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
function StatusDonut({ data }: { data: AnalyticsOverview["status"] }) {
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
          Sepanjang waktu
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
    return <KpiGridSkeleton kpis={4} cards={3} />;
  }

  if (isError || !data) {
    return <div className="t-panel" style={{ padding: 18 }}>Analitik tidak dapat dimuat.</div>;
  }

  const r = data.ringkasan;
  return (
    <div>
      <div className="t-pagehead">
        <span className="t-eyebrow">Dashboard Pimpinan</span>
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
    </div>
  );
}

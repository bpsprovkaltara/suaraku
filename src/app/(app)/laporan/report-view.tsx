"use client";

import { Button } from "@bpsprovkaltara/design-system";

import { Icon } from "@/presentation/components/icon";
import { FadeIn } from "@/presentation/components/fade-in";
import { KpiGridSkeleton } from "@/presentation/components/skeleton";
import { useMonthlyReport } from "@/presentation/hooks/use-tickets";
import { useFeedbackReport } from "@/presentation/hooks/use-anon-feedback";
import {
  AdminPerformance,
  CategoryChart,
  Satisfaction,
  StatusDonut,
} from "@/app/(app)/analitik/analytics-view";

function fmtDec(n: number): string {
  return String(n).replace(".", ",");
}

// MoM delta indicator. `invert` = true means lower is better (e.g. avgHari).
function Delta({ value, invert = false }: { value: number; invert?: boolean }) {
  if (value === 0) {
    return (
      <span className="t-kpi-delta" style={{ color: "hsl(var(--content-tertiary))" }}>
        = sama bulan lalu
      </span>
    );
  }
  const positive = invert ? value < 0 : value > 0;
  const color = positive ? "hsl(var(--feedback-success))" : "hsl(var(--feedback-danger))";
  const arrow = value > 0 ? "▲" : "▼";
  const sign = value > 0 ? "+" : "";
  return (
    <span className="t-kpi-delta" style={{ color, fontSize: 11.5 }}>
      {arrow} {sign}{fmtDec(Math.abs(value))} vs bulan lalu
    </span>
  );
}

// KPI card rendered without the design-system KpiCard (to allow ReactNode sub-lines)
function KpiBlock({
  title,
  value,
  helper,
  delta,
  invert = false,
}: {
  title: string;
  value: string;
  helper?: string;
  delta: number;
  invert?: boolean;
}) {
  return (
    <div
      className="t-panel"
      style={{
        padding: "16px 18px",
        borderLeft: "4px solid hsl(var(--brand-primary))",
        display: "flex",
        flexDirection: "column",
        gap: 4,
      }}
    >
      <div
        style={{
          fontSize: 11,
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.07em",
          color: "hsl(var(--content-tertiary))",
        }}
      >
        {title}
      </div>
      <div
        style={{
          fontSize: 26,
          fontWeight: 700,
          fontFamily: "var(--font-mono)",
          color: "hsl(var(--content-primary))",
          lineHeight: 1.1,
        }}
      >
        {value}
      </div>
      {helper && (
        <div style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))" }}>{helper}</div>
      )}
      <Delta value={delta} invert={invert} />
    </div>
  );
}

function fmtTanggal(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

// SUPERADMIN-only recap of the anonymous kritik & saran channel.
function FeedbackSection() {
  const { data, isLoading, isError } = useFeedbackReport(true);

  if (isLoading) {
    return (
      <div className="t-panel" style={{ padding: 18 }}>
        Memuat rekap kritik &amp; saran…
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="t-panel" style={{ padding: 18 }}>
        Rekap kritik &amp; saran tidak dapat dimuat.
      </div>
    );
  }

  const { current: c, delta } = data;

  return (
    <>
      <div className="t-pagehead" style={{ marginTop: 28 }}>
        <span className="t-eyebrow">Kritik &amp; Saran</span>
        <h1>Rekap Kritik &amp; Saran</h1>
        <p>{data.periode.label} — kanal anonim (tanpa identitas)</p>
      </div>

      <div className="t-kpis">
        <KpiBlock title="Masukan Masuk" value={String(c.masuk)} delta={delta.masuk} />
      </div>

      <div className="t-an-grid t-an-2">
        <div className="t-panel" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 14 }}>Per Kategori</h3>
          {c.perKategori.length === 0 ? (
            <p style={{ color: "hsl(var(--content-tertiary))", fontSize: 13 }}>
              Belum ada masukan pada periode ini.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {c.perKategori.map((k) => (
                <div
                  key={k.kategori ?? "__none__"}
                  style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}
                >
                  <span>{k.kategori ?? "Tanpa kategori"}</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontWeight: 700 }}>{k.n}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="t-panel" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0, marginBottom: 12, fontSize: 14 }}>
            Daftar Masukan ({c.entri.length})
          </h3>
          {c.entri.length === 0 ? (
            <p style={{ color: "hsl(var(--content-tertiary))", fontSize: 13 }}>
              Belum ada masukan pada periode ini.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12, maxHeight: 420, overflowY: "auto" }}>
              {c.entri.map((e, i) => (
                <div
                  key={i}
                  style={{
                    paddingBottom: 12,
                    borderBottom: "1px solid hsl(var(--border-subtle))",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      marginBottom: 4,
                      fontSize: 11,
                      color: "hsl(var(--content-tertiary))",
                    }}
                  >
                    {e.kategoriBebas && (
                      <span
                        style={{
                          padding: "1px 7px",
                          borderRadius: 999,
                          background: "hsl(var(--surface-sunken))",
                          fontWeight: 600,
                        }}
                      >
                        {e.kategoriBebas}
                      </span>
                    )}
                    <span>{fmtTanggal(e.createdAt)}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>{e.isi}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export function ReportView({ canSeeFeedback = false }: { canSeeFeedback?: boolean }) {
  const { data, isLoading, isError } = useMonthlyReport();

  if (isLoading) {
    return <KpiGridSkeleton kpis={5} cards={3} />;
  }

  if (isError || !data) {
    return (
      <div className="t-panel" style={{ padding: 18 }}>
        Laporan tidak dapat dimuat.
      </div>
    );
  }

  const { periode, current: c, delta } = data;
  const r = c.ringkasan;

  return (
    <FadeIn>
      <div className="t-pagehead">
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div>
            <span className="t-eyebrow">Laporan Bulanan</span>
            <h1>Laporan Kinerja Layanan</h1>
            <p>{periode.label}</p>
          </div>
          <Button
            className="t-no-print"
            onClick={() => window.print()}
            style={{ flexShrink: 0, marginTop: 8 }}
          >
            <Icon name="fileText" size={15} />
            Cetak / PDF
          </Button>
        </div>
      </div>

      <div className="t-kpis">
        <KpiBlock title="Tiket Masuk" value={String(r.masuk)} delta={delta.masuk} />
        <KpiBlock title="Tiket Selesai" value={String(r.selesai)} delta={delta.selesai} />
        <KpiBlock
          title="Rasio Penyelesaian"
          value={`${r.selesaiPct}%`}
          helper="Selesai ÷ Masuk"
          delta={delta.selesaiPct}
        />
        <KpiBlock
          title="Rata-rata Penyelesaian"
          value={`${fmtDec(r.avgHari)} hari`}
          delta={delta.avgHari}
          invert
        />
        <KpiBlock
          title="Kepuasan"
          value={`${fmtDec(r.kepuasan)}/5`}
          helper={`${r.jumlahPenilaian} penilaian`}
          delta={delta.kepuasan}
        />
      </div>

      {/* StatusDonut + CategoryChart */}
      {/* StatusDonut sub-label: hardcoded "Sepanjang waktu" — TODO: accept label prop for periode.label */}
      {/* CategoryChart shows tickets created in periode.label — label is in the panel title */}
      <div className="t-an-grid t-an-2">
        <StatusDonut data={c.status} />
        <CategoryChart data={c.kategori} />
      </div>

      {/* Admin performance — cohort = closed-in-month (TUTUP events in range) */}
      {/* Sub-label: hardcoded "Kuartal berjalan" — TODO: accept label prop for periode.label */}
      <div className="t-an-grid">
        <AdminPerformance data={c.admin} />
      </div>

      {/* Satisfaction */}
      <div className="t-an-grid t-an-2b">
        <Satisfaction
          kepuasan={c.kepuasan}
          avgKepuasan={r.kepuasan}
          jumlahPenilaian={r.jumlahPenilaian}
        />
      </div>

      {canSeeFeedback && <FeedbackSection />}
    </FadeIn>
  );
}

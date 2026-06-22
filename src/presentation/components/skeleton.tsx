"use client";

// ─── Skeleton primitives ──────────────────────────────────────────────────────
// Built on the existing .t-skel / .t-skel--kpi / .t-skel--card CSS classes
// from chrome.css. Shimmer animation and reduced-motion handling are already
// declared there — no extra CSS needed here.

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

export function Skeleton({
  width,
  height,
  radius,
  className = "",
  style,
}: SkeletonProps) {
  return (
    <div
      className={`t-skel ${className}`.trim()}
      style={{
        width,
        height,
        borderRadius: radius,
        ...style,
      }}
    />
  );
}

// ─── TableRowsSkeleton ────────────────────────────────────────────────────────
// Mirrors the t-mtable layout used in inbox-table and users-manager.

export function TableRowsSkeleton({ rows = 6, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div style={{ padding: "12px 0" }} aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            gap: 16,
            padding: "12px 16px",
            borderBottom: "1px solid hsl(var(--border-subtle))",
            alignItems: "center",
          }}
        >
          <div style={{ flex: 2, display: "flex", flexDirection: "column", gap: 6 }}>
            <Skeleton height={14} width="60%" />
            <Skeleton height={11} width="40%" />
          </div>
          {Array.from({ length: cols - 1 }).map((_, j) => (
            <Skeleton key={j} height={22} width={80} style={{ flexShrink: 0 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

// ─── TicketDetailSkeleton ─────────────────────────────────────────────────────
// Mirrors the t-detail grid layout: main content (left) + meta card (right).

export function TicketDetailSkeleton() {
  return (
    <div aria-hidden>
      {/* Back link placeholder */}
      <Skeleton height={14} width={80} style={{ marginBottom: 18 }} />
      {/* Title + status row */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
        <Skeleton height={18} width={90} />
        <Skeleton height={22} width={80} radius={9999} />
      </div>
      <Skeleton height={28} width="55%" style={{ marginBottom: 16 }} />
      {/* Meta tags row */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <Skeleton height={22} width={100} radius={9999} />
        <Skeleton height={22} width={80} radius={9999} />
        <Skeleton height={22} width={120} radius={9999} />
      </div>
      {/* Detail grid */}
      <div className="t-detail">
        {/* Main content */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Skeleton height={120} />
          <Skeleton height={80} />
          <Skeleton height={60} />
        </div>
        {/* Sidebar meta card */}
        <div className="t-meta-card">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="t-meta-row">
              <Skeleton height={10} width={80} style={{ marginBottom: 8 }} />
              <Skeleton height={18} width="70%" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── KpiGridSkeleton ──────────────────────────────────────────────────────────
// Mirrors the t-kpis grid (4 KPI cards) + chart/body blocks below.
// Mirrors ReviewSkeleton shape from feedback-review.tsx.

export function KpiGridSkeleton({ kpis = 4, cards = 4 }: { kpis?: number; cards?: number }) {
  return (
    <div aria-hidden>
      <div className="t-kpis">
        {Array.from({ length: kpis }).map((_, i) => (
          <div key={i} className="t-skel t-skel--kpi" />
        ))}
      </div>
      {cards > 0 && (
        <div className="t-feed" style={{ marginTop: 20 }}>
          {Array.from({ length: cards }).map((_, i) => (
            <div key={i} className="t-skel t-skel--card" />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ListSkeleton ─────────────────────────────────────────────────────────────
// Generic list of skeleton rows — used for kategori list, wizard category grid.

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, padding: "12px 0" }} aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 16px" }}
        >
          <Skeleton height={36} width={36} radius="var(--radius-md)" style={{ flexShrink: 0 }} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
            <Skeleton height={14} width="50%" />
            <Skeleton height={11} width="35%" />
          </div>
          <Skeleton height={22} width={60} radius={9999} style={{ flexShrink: 0 }} />
        </div>
      ))}
    </div>
  );
}

// ─── CategoryGridSkeleton ─────────────────────────────────────────────────────
// Mirrors the t-catgrid layout in wizard.tsx step 1.

export function CategoryGridSkeleton({ items = 6 }: { items?: number }) {
  return (
    <div
      className="t-catgrid"
      aria-hidden
      style={{ gap: 10 }}
    >
      {Array.from({ length: items }).map((_, i) => (
        <div
          key={i}
          style={{
            padding: 16,
            border: "1.5px solid hsl(var(--border-subtle))",
            borderRadius: "var(--radius-lg)",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <Skeleton height={40} width={40} radius="var(--radius-md)" />
          <Skeleton height={14} width="70%" />
          <Skeleton height={11} width="50%" />
        </div>
      ))}
    </div>
  );
}

import type { Priority, TicketStatus } from "@/generated/prisma/client";
import { PRIORITY_CONFIG, STATUS_CONFIG } from "@/application/tickets/status";

/** Status pill (.t-status) — colour driven by ticket lifecycle config. */
export function TStatus({
  status,
  size = "md",
}: {
  status: TicketStatus;
  size?: "sm" | "md";
}) {
  const s = STATUS_CONFIG[status];
  return (
    <span
      className="t-status"
      style={{
        background: `hsl(${s.hsl} / .12)`,
        color: `hsl(${s.hsl})`,
        padding: size === "sm" ? "2px 8px" : "3px 10px",
        fontSize: size === "sm" ? 11 : 12,
      }}
    >
      <span className="t-status__dot" style={{ background: `hsl(${s.hsl})` }} />
      {s.label}
    </span>
  );
}

/** Priority marker (.t-prio). */
export function TPriority({ level }: { level: Priority }) {
  const p = PRIORITY_CONFIG[level];
  return (
    <span className="t-prio" style={{ color: `hsl(${p.hsl})` }}>
      <span className="t-prio__bar" style={{ background: `hsl(${p.hsl})` }} />
      {p.label}
    </span>
  );
}

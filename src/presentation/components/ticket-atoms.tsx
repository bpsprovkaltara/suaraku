import type { Priority, TicketStatus } from "@/generated/prisma/client";
import { PRIORITY_CONFIG, STATUS_CONFIG } from "@/application/tickets/status";
import { Icon, type IconName } from "@/presentation/components/icon";

const DEFAULT_AVATAR_COLOR = "214 52% 30%";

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

/** Category chip (.t-cat) — icon tinted by the handling bidang's colour. */
export function TCat({
  label,
  icon,
  bidangColor,
  withIcon = true,
}: {
  label: string;
  icon?: string | null;
  bidangColor?: string;
  withIcon?: boolean;
}) {
  return (
    <span className="t-cat">
      {withIcon && icon && (
        <span style={{ color: `hsl(${bidangColor ?? DEFAULT_AVATAR_COLOR})`, display: "flex" }}>
          <Icon name={icon as IconName} size={13} />
        </span>
      )}
      {label}
    </span>
  );
}

/** Initials avatar (.t-assignee). Renders an empty dashed slot when no user. */
export function Avatar({
  inisial,
  nama,
  color,
  size = 26,
}: {
  inisial?: string | null;
  nama?: string | null;
  color?: string | null;
  size?: number;
}) {
  if (!inisial) {
    return (
      <span
        className="t-assignee t-assignee--empty"
        style={{ width: size, height: size }}
        title="Belum ditugaskan"
      >
        <Icon name="user" size={13} />
      </span>
    );
  }
  return (
    <span
      className="t-assignee"
      style={{
        width: size,
        height: size,
        background: `hsl(${color ?? DEFAULT_AVATAR_COLOR})`,
        fontSize: size * 0.38,
      }}
      title={nama ?? undefined}
    >
      {inisial}
    </span>
  );
}

/** Read-only star rating display (.t-stars). */
export function Stars({ value, size = 18 }: { value: number; size?: number }) {
  return (
    <span className="t-stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`t-star${value >= n ? " is-on" : ""}`}>
          <Icon
            name="star"
            size={size}
            style={{ fill: value >= n ? "currentColor" : "none" }}
          />
        </span>
      ))}
    </span>
  );
}

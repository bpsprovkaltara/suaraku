import type { Priority, TicketStatus } from "@/core/entities/enums";
import { StatusBadge } from "@/presentation/components/ui/status-badge";
import { priorityBadge, statusBadge } from "@/presentation/lib/design-system-adapters";
import { Icon, type IconName } from "@/presentation/components/icon";

const DEFAULT_AVATAR_COLOR = "214 52% 30%";

/** Ticket status mapped onto the generic DS status surface. */
export function TStatus({
  status,
  size = "md",
}: {
  status: TicketStatus;
  size?: "sm" | "md";
}) {
  const config = statusBadge(status);
  return (
    <StatusBadge tone={config.tone} className={size === "sm" ? "px-2 py-0.5 text-[11px]" : undefined}>
      {config.label}
    </StatusBadge>
  );
}

/** Priority marker (.t-prio). */
export function TPriority({ level }: { level: Priority }) {
  const config = priorityBadge(level);
  return (
    <StatusBadge tone={config.tone} className="px-2 py-0.5 text-[11px]">
      {config.label}
    </StatusBadge>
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
  foto,
}: {
  inisial?: string | null;
  nama?: string | null;
  color?: string | null;
  size?: number;
  /** Foto pegawai dari Menara. Inisial tetap fallback saat null atau gagal dimuat. */
  foto?: string | null;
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
        position: "relative",
        overflow: "hidden",
      }}
      title={nama ?? undefined}
    >
      {inisial}
      {foto && (
        // eslint-disable-next-line @next/next/no-img-element -- host bervariasi (Menara), hindari images.remotePatterns
        <img
          src={foto}
          alt=""
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      )}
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

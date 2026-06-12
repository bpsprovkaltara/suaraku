import type { CSSProperties, SelectHTMLAttributes } from "react";

const SELECT_STYLE: CSSProperties = {
  height: 36,
  border: "1.5px solid hsl(var(--border-default))",
  borderRadius: "var(--radius-md)",
  padding: "0 10px",
  fontSize: 13,
  fontFamily: "var(--font-sans)",
  color: "hsl(var(--content-primary))",
  background: "hsl(var(--surface-raised))",
};

interface NativeSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  fullWidth?: boolean;
}

export function NativeSelect({ fullWidth, style, ...props }: NativeSelectProps) {
  return (
    <select
      style={{ ...SELECT_STYLE, width: fullWidth ? "100%" : undefined, ...style }}
      {...props}
    />
  );
}

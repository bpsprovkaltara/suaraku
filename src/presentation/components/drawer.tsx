"use client";

import { FormSheet } from "@bpsprovkaltara/design-system";

import { Icon, type IconName } from "@/presentation/components/icon";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  icon?: IconName;
  footer?: React.ReactNode;
  children: React.ReactNode;
  width?: number | string;
}

/**
 * Suaraku drawer — thin wrapper over DS `FormSheet` keeping the existing app API.
 * Width is applied via a CSS variable because FormSheet portals content to `body`
 * and only exposes `className` (no `style` prop).
 */
export function Drawer({
  open,
  onClose,
  title,
  desc,
  icon,
  footer,
  children,
  width = 480,
}: DrawerProps) {
  const maxWidth = typeof width === "number" ? `${width}px` : width;

  return (
    <>
      {open ? (
        <style>{`html { --suaraku-drawer-width: ${maxWidth}; }`}</style>
      ) : null}
      <FormSheet
        open={open}
        onOpenChange={(next) => {
          if (!next) onClose();
        }}
        title={title}
        description={desc}
        footer={footer}
        side="right"
        className="w-full sm:max-w-[var(--suaraku-drawer-width,480px)] lg:max-w-[var(--suaraku-drawer-width,480px)]"
      >
        {icon ? (
          <span className="mb-1 inline-flex h-8 w-8 items-center justify-center rounded-md bg-muted">
            <Icon name={icon} size={18} />
          </span>
        ) : null}
        {children}
      </FormSheet>
    </>
  );
}

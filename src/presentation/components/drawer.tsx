"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@bpsprovkaltara/design-system";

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
 * Suaraku drawer — thin wrapper over DS `Sheet` (side=right) keeping the existing app API.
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
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 p-0 sm:max-w-[var(--drawer-width)]"
        style={{ ["--drawer-width" as string]: maxWidth }}
      >
        <SheetHeader className="border-b border-border px-4 py-3 text-left">
          <SheetTitle className="flex items-center gap-2">
            {icon ? (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                <Icon name={icon} size={18} />
              </span>
            ) : null}
            {title}
          </SheetTitle>
          {desc ? <SheetDescription>{desc}</SheetDescription> : null}
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer ? (
          <SheetFooter className="border-t border-border px-4 py-3">{footer}</SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

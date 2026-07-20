"use client";

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@bpsprovkaltara/design-system";

import { Icon, type IconName } from "@/presentation/components/icon";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  icon?: IconName;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/**
 * Suaraku modal — thin wrapper over DS `Dialog` keeping the existing app API.
 */
export function Modal({
  open,
  onClose,
  title,
  desc,
  icon,
  footer,
  children,
  className,
}: ModalProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className={className}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {icon ? (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-muted">
                <Icon name={icon} size={18} />
              </span>
            ) : null}
            {title}
          </DialogTitle>
          {desc ? <DialogDescription>{desc}</DialogDescription> : null}
        </DialogHeader>
        <div className="space-y-3">{children}</div>
        {footer ? <DialogFooter>{footer}</DialogFooter> : null}
      </DialogContent>
    </Dialog>
  );
}

/** Convenience footer buttons for confirm-style modals. */
export function ModalActions({
  onCancel,
  onConfirm,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  busy = false,
  destructive = false,
}: {
  onCancel: () => void;
  onConfirm: () => void;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  destructive?: boolean;
}) {
  return (
    <>
      <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
        {cancelLabel}
      </Button>
      <Button
        type="button"
        variant={destructive ? "destructive" : "default"}
        disabled={busy}
        onClick={onConfirm}
      >
        {busy ? "Memproses…" : confirmLabel}
      </Button>
    </>
  );
}

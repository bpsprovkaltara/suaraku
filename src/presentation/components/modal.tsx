"use client";

import {
  Button,
  FormDialog,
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
 * Suaraku modal — thin wrapper over DS `FormDialog` keeping the existing app API.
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
    <FormDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={title}
      description={desc}
      className={className}
    >
      {icon ? (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-muted">
          <Icon name={icon} size={18} />
        </span>
      ) : null}
      {children}
      {footer ? (
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {footer}
        </div>
      ) : null}
    </FormDialog>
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

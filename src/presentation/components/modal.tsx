"use client";

import { Button } from "@/presentation/components/ui/button";
import { FormDialog } from "@/presentation/components/ui/form-dialog";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Diterima untuk kompatibilitas pemanggil lama; tidak dirender. */
  icon?: string;
}

/**
 * Suaraku modal — wrapper tipis di atas DS `FormDialog`.
 * Konfirmasi destruktif memakai `ConfirmDialog`, bukan komponen ini.
 */
export function Modal({
  open,
  onClose,
  title,
  desc,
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
      {children}
      {footer ? (
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>
      ) : null}
    </FormDialog>
  );
}

/** Tombol footer untuk modal non-destruktif. */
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

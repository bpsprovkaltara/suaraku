"use client";

import { FormSheet } from "@/presentation/components/ui/form-sheet";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  desc?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
  /** Diterima untuk kompatibilitas pemanggil lama; tidak dirender. */
  icon?: string;
  width?: number | string;
}

/**
 * Suaraku drawer — wrapper tipis di atas DS `FormSheet`.
 * Lebar lewat className (480px), bukan injeksi CSS ke `html`.
 */
export function Drawer({
  open,
  onClose,
  title,
  desc,
  footer,
  children,
}: DrawerProps) {
  return (
    <FormSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={title}
      description={desc}
      footer={footer}
      side="right"
      className="sm:max-w-[480px] lg:max-w-[480px]"
    >
      {children}
    </FormSheet>
  );
}

"use client";

import { useState, type ReactNode } from "react";

import { REVEAL } from "@/presentation/lib/motion-classes";
import { cn } from "@/presentation/lib/utils";

/**
 * Panel yang isinya berganti (tab, langkah wizard): saat `switchKey` berubah,
 * isi baru di-mount ulang dengan fade + naik 8px (motion standard T6). Render
 * pertama tidak dianimasikan karena transisi halaman (`template.tsx`) sudah
 * menampilkannya.
 */
export function SwitchReveal({
  switchKey,
  className,
  children,
}: {
  switchKey: string | number;
  className?: string;
  children: ReactNode;
}) {
  const [prevKey, setPrevKey] = useState(switchKey);
  const [switched, setSwitched] = useState(false);
  if (prevKey !== switchKey) {
    setPrevKey(switchKey);
    setSwitched(true);
  }

  return (
    <div key={switchKey} className={cn(switched && REVEAL, className)}>
      {children}
    </div>
  );
}

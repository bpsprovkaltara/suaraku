"use client";

import { useState } from "react";

/**
 * Mengenali item yang muncul setelah data pertama kali siap (balasan baru di
 * timeline, komentar baru). Item awal tidak dianimasikan karena konten sudah
 * memudar masuk bersama halamannya; hanya item yang ditambahkan kemudian yang
 * diberi animasi masuk. Panggil sebelum early return; `ready` = data termuat.
 */
export function useNewKeys(keys: readonly string[], ready = true): (key: string) => boolean {
  const [initial, setInitial] = useState<ReadonlySet<string> | null>(() =>
    ready ? new Set(keys) : null,
  );
  if (initial === null && ready) {
    setInitial(new Set(keys));
  }
  return (key) => initial !== null && !initial.has(key);
}

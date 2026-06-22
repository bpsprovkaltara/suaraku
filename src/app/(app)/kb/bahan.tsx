"use client";

import { Icon } from "@/presentation/components/icon";

export function Bahan() {
  return (
    <div className="t-kbnote" style={{ marginTop: 8 }}>
      <Icon name="settings" size={15} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>Fitur ini sedang dalam pengembangan — segera hadir.</span>
    </div>
  );
}

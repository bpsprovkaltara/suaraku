"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@bpsprovkaltara/design-system";
import type { Role } from "@/core/entities/enums";
import { Bahan } from "./bahan";
import { Walkthrough } from "./walkthrough";

type Tab = "panduan" | "bahan";

export function KbView({ role }: { role: Role }) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<Tab>(
    searchParams.get("tab") === "bahan" ? "bahan" : "panduan",
  );

  return (
    <div>
      <div className="mb-[22px]">
        <PageHeader
          title="Basis Pengetahuan"
          description="Panduan penggunaan Suaraku dan bahan referensi internal BPS Kaltara."
        />
      </div>

      <div className="t-tabs" style={{ marginBottom: 22 }}>
        <button
          type="button"
          className={`t-tab${activeTab === "panduan" ? " is-active" : ""}`}
          onClick={() => setActiveTab("panduan")}
        >
          Panduan
        </button>
        <button
          type="button"
          className={`t-tab${activeTab === "bahan" ? " is-active" : ""}`}
          onClick={() => setActiveTab("bahan")}
        >
          Bahan
        </button>
      </div>

      {activeTab === "panduan" ? <Walkthrough role={role} /> : <Bahan />}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader } from "@/presentation/components/ui/page-header";
import { Tabs, TabsList, TabsTrigger } from "@/presentation/components/ui/tabs";
import { SwitchReveal } from "@/presentation/components/switch-reveal";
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

      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as Tab)}>
        <TabsList className="mb-[22px]">
          <TabsTrigger value="panduan">Panduan</TabsTrigger>
          <TabsTrigger value="bahan">Bahan</TabsTrigger>
        </TabsList>
      </Tabs>

      <SwitchReveal switchKey={activeTab}>
        {activeTab === "panduan" ? <Walkthrough role={role} /> : <Bahan />}
      </SwitchReveal>
    </div>
  );
}

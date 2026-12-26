"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/presentation/components/ui/tabs";
import { SwitchReveal } from "@/presentation/components/switch-reveal";

import { KategoriManagement } from "./kategori-management";
import { FeedbackKategoriManagement } from "./feedback-kategori-management";

type Tab = "tiket" | "kritik-saran";

export function KategoriTabs() {
  const [activeTab, setActiveTab] = useState<Tab>("tiket");

  return (
    <div>
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as Tab)}>
        <TabsList className="mb-[22px]">
          <TabsTrigger value="tiket">Tiket</TabsTrigger>
          <TabsTrigger value="kritik-saran">Ide dan Masukan</TabsTrigger>
        </TabsList>
      </Tabs>

      <SwitchReveal switchKey={activeTab}>
        {activeTab === "tiket" ? <KategoriManagement /> : <FeedbackKategoriManagement />}
      </SwitchReveal>
    </div>
  );
}

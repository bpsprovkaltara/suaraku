"use client";

import { useState } from "react";
import type { Role } from "@/generated/prisma/client";
import { Bahan } from "./bahan";
import { Walkthrough } from "./walkthrough";

type Tab = "panduan" | "bahan";

export function KbView({ role }: { role: Role }) {
  const [activeTab, setActiveTab] = useState<Tab>("panduan");

  return (
    <div>
      <div className="t-pagehead">
        <h1>Knowledge Base</h1>
        <p>Panduan penggunaan Suaraku dan bahan referensi internal BPS Kaltara.</p>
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

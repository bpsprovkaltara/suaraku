"use client";

import { useState } from "react";

import { KategoriManagement } from "./kategori-management";
import { FeedbackKategoriManagement } from "./feedback-kategori-management";

type Tab = "tiket" | "kritik-saran";

export function KategoriTabs() {
  const [activeTab, setActiveTab] = useState<Tab>("tiket");

  return (
    <div>
      <div className="t-tabs" style={{ marginBottom: 22 }}>
        <button
          type="button"
          className={`t-tab${activeTab === "tiket" ? " is-active" : ""}`}
          onClick={() => setActiveTab("tiket")}
        >
          Tiket
        </button>
        <button
          type="button"
          className={`t-tab${activeTab === "kritik-saran" ? " is-active" : ""}`}
          onClick={() => setActiveTab("kritik-saran")}
        >
          Kritik &amp; Saran
        </button>
      </div>

      {activeTab === "tiket" ? <KategoriManagement /> : <FeedbackKategoriManagement />}
    </div>
  );
}

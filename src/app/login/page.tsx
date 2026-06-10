import "@/presentation/styles/chrome.css";
import { Suspense } from "react";

import { Icon } from "@/presentation/components/icon";
import { LoginForm } from "./login-form";

const FEATURES = [
  { icon: "ticket" as const, text: "Pelaporan terpandu, tiga langkah" },
  { icon: "trending" as const, text: "Pelacakan status secara real-time" },
  { icon: "shield" as const, text: "Kritik & saran anonim, tanpa jejak" },
];

const STATS = [
  { value: "5", label: "Bidang penanganan" },
  { value: "7", label: "Kategori layanan" },
  { value: "1.8 hr", label: "Rata-rata tuntas" },
];

export default function LoginPage() {
  return (
    <div className="t-login">
      <aside className="t-login__brand">
        <div className="t-login__bars">
          {[34, 58, 42, 72, 50, 88, 64, 40, 76, 54, 92, 48].map((h, i) => (
            <span
              key={i}
              className={i % 4 === 3 ? "is-amber" : undefined}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
        <div className="t-login__texture" />

        <div className="t-login__brandtop">
          <div className="t-login__logo">
            <span
              style={{
                width: 42,
                height: 42,
                borderRadius: 11,
                background: "hsl(var(--brand-accent))",
                color: "hsl(var(--navy-950))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 18,
              }}
            >
              S
            </span>
            <div>
              <div className="t1">Suaraku</div>
              <div className="t2">BPS Provinsi Kalimantan Utara</div>
            </div>
          </div>
        </div>

        <div className="t-login__hero">
          <span className="t-login__eyebrow">Pelaporan & Masukan Pegawai</span>
          <h2>
            Satu pintu untuk semua <em>keluhan & masukan</em> pegawai.
          </h2>
          <p>
            Laporkan kendala, lacak penanganannya, dan sampaikan masukan secara
            terbuka maupun anonim — semua dalam satu kanal resmi.
          </p>
          <ul className="t-login__feats">
            {FEATURES.map((f) => (
              <li key={f.text}>
                <span className="fic">
                  <Icon name={f.icon} size={15} />
                </span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="t-login__brandfoot">
          <div className="t-login__stats">
            {STATS.map((s) => (
              <div key={s.label} className="stat">
                <b>{s.value}</b>
                <span>{s.label}</span>
              </div>
            ))}
          </div>
          <div className="t-login__foot">
            © {2026} Badan Pusat Statistik Provinsi Kalimantan Utara.
          </div>
        </div>
      </aside>

      <div className="t-login__form">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}

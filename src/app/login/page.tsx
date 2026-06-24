import "@/presentation/styles/chrome.css";
import { Suspense } from "react";

import { LoginForm } from "./login-form";

const STATS = [
  { value: "5", label: "Bidang penanganan" },
  { value: "7", label: "Kategori layanan" },
  { value: "1.8 hr", label: "Rata-rata tuntas" },
];

export default function LoginPage() {
  return (
    <div className="t-login">
      <aside className="t-login__brand">
        <div className="t-login__texture" />
        <div className="t-login__aurora" aria-hidden />

        <div className="t-login__brandtop">
          <div className="t-login__logo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/suaraku.svg"
              alt="Suaraku"
              style={{ height: 64, width: "auto" }}
            />
          </div>
        </div>

        <div className="t-login__hero">
          <h2>
            Tempat untuk semua <br />
            <em>keluhan &amp; masukan</em>.
          </h2>
          <p>
            Laporkan kendala, lacak penanganannya, dan sampaikan masukan secara
            terbuka maupun anonim.
          </p>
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

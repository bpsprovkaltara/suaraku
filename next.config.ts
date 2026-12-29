import type { NextConfig } from "next";
import path from "node:path";

const isProd = process.env.NODE_ENV === "production";
const impeccableLiveDev =
  process.env.NODE_ENV === "development" ? " http://localhost:8400" : "";

// Foto pegawai Menara dirender via <img src> langsung dari origin Menara (bukan
// next/image, lihat presentation/components/app-shell.tsx). CSP img-src harus
// mengizinkan origin itu secara eksplisit atau foto akan diblokir browser.
function menaraImgSrc(): string {
  const base = process.env.MENARA_BASE_URL;
  if (!base) return "";
  try {
    return ` ${new URL(base).origin}`;
  } catch {
    return "";
  }
}

// Firebase Cloud Messaging di /m mendaftarkan perangkat lewat dua API Google ini.
const firebaseConnectSrc =
  " https://firebaseinstallations.googleapis.com https://fcmregistrations.googleapis.com";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline' 'unsafe-eval'${impeccableLiveDev}`,
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: blob:${menaraImgSrc()}`,
      "font-src 'self' data:",
      `connect-src 'self'${impeccableLiveDev}${firebaseConnectSrc}`,
      "worker-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
  ...(isProd
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
];

const nextConfig: NextConfig = {
  // Emit a self-contained server bundle (.next/standalone) for slim Docker images.
  output: "standalone",
  turbopack: {
    root: path.resolve(__dirname),
  },
  experimental: {
    optimizePackageImports: ["motion"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;

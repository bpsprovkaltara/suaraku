import type { MetadataRoute } from "next";

// Manifest aplikasi ponsel /m. Wajib agar /m bisa ditambahkan ke Layar Utama
// (di iPhone, push web hanya bekerja dari aplikasi Layar Utama).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Suaraku",
    short_name: "Suaraku",
    description: "Laporan dan layanan pegawai BPS Provinsi Kalimantan Utara",
    id: "/m",
    start_url: "/m",
    scope: "/m",
    display: "standalone",
    background_color: "#182f4e",
    theme_color: "#182f4e",
    lang: "id",
    icons: [
      { src: "/ikon/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/ikon/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/ikon/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

/**
 * Transisi halaman (motion standard T6): konten halaman memudar masuk dengan
 * naik 8px saat rute berganti. Template di-mount ulang di setiap navigasi,
 * sementara AppShell (sidebar, topbar, breadcrumb) di layout tetap diam.
 * Tidak ada animasi keluar. `animate-page-in` berasal dari token design
 * system dan dimatikan oleh aturan global `prefers-reduced-motion`.
 */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}

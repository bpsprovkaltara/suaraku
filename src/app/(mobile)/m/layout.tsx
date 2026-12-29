/**
 * Layout aplikasi ponsel `/m`: gerbang sesi di server dan kerangka ringan
 * tanpa AppShell dasbor. Provider sesi dan query datang dari root layout.
 */

import type { Metadata, Viewport } from "next";

import { requireUser } from "@/application/auth/session";
import { roleHome } from "@/application/rbac/home";
import { MobileShell } from "@/presentation/components/mobile/mobile-shell";

export const metadata: Metadata = {
  title: { default: "Suaraku", template: "%s · Suaraku" },
  appleWebApp: { capable: true, title: "Suaraku", statusBarStyle: "default" },
  manifest: "/manifest.webmanifest",
  icons: { apple: "/ikon/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#182f4e",
};

export default async function MobileLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <MobileShell webHref={roleHome(user.role)}>{children}</MobileShell>;
}

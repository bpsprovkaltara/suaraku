import type { Role } from "@/generated/prisma/client";
import type { IconName } from "@/presentation/components/icon";

export type NavLink = {
  id: string;
  label: string;
  icon: IconName;
  href: string;
  count?: number;
};
export type NavSection = { section: string };
export type NavItem = NavLink | NavSection;

export function isNavLink(item: NavItem): item is NavLink {
  return "id" in item;
}

/** Sidebar navigation per role — ported from ui_kits/ticketing NAVS. */
export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  PEGAWAI: [
    { section: "Layanan" },
    { id: "tiket-saya", label: "Tiket Saya", icon: "ticket", href: "/tiket-saya" },
    { section: "Bantuan" },
    { id: "kb", label: "Knowledge Base", icon: "book", href: "/kb" },
    { id: "kritik-saran", label: "Kritik & Saran", icon: "shield", href: "/kritik-saran" },
  ],
  ADMIN: [
    { section: "Bidang" },
    { id: "kotak-masuk", label: "Kotak Masuk", icon: "inbox", href: "/kotak-masuk" },
    { id: "kb", label: "Knowledge Base", icon: "book", href: "/kb" },
  ],
  SUPERADMIN: [
    { section: "Operasional" },
    { id: "kotak-masuk", label: "Kotak Masuk", icon: "inbox", href: "/kotak-masuk" },
    { id: "analitik", label: "Analitik", icon: "chart", href: "/analitik" },
    { section: "Administrasi" },
    { id: "pengguna", label: "Manajemen Pengguna", icon: "users", href: "/pengguna" },
    { id: "kategori", label: "Manajemen Kategori", icon: "tag", href: "/kategori" },
    { id: "kritik-saran", label: "Kritik & Saran", icon: "shield", href: "/kritik-saran" },
    { id: "notifikasi", label: "Notifikasi & Webhook", icon: "bell", href: "/notifikasi" },
    { id: "kb", label: "Knowledge Base", icon: "book", href: "/kb" },
  ],
  PIMPINAN: [
    { section: "Pimpinan" },
    { id: "analitik", label: "Analitik", icon: "chart", href: "/analitik" },
    { id: "kotak-masuk", label: "Kotak Masuk", icon: "inbox", href: "/kotak-masuk" },
    { id: "kb", label: "Knowledge Base", icon: "book", href: "/kb" },
  ],
};

export const ROLE_LABEL: Record<Role, string> = {
  PEGAWAI: "Pegawai",
  ADMIN: "Admin",
  SUPERADMIN: "Super Admin",
  PIMPINAN: "Pimpinan",
};

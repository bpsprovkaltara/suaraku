import type { NavIconName } from "./nav-icons";
import type { Role } from "@/core/entities/enums";

export type NavLink = {
  id: string;
  label: string;
  icon: NavIconName;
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
    {
      id: "tiket-saya",
      label: "Tiket Saya",
      icon: "ticket",
      href: "/tiket-saya",
    },
    {
      id: "kritik-saran",
      label: "Ide dan Masukan",
      icon: "shield",
      href: "/kritik-saran",
    },
    {
      id: "forum",
      label: "Forum Aspirasi",
      icon: "messageCircle",
      href: "/forum",
    },
    {
      id: "voting",
      label: "Voting Pegawai",
      icon: "award",
      href: "/voting",
    },
    { section: "Bantuan" },
    { id: "kb", label: "Basis Pengetahuan", icon: "book", href: "/kb" },
  ],
  ADMIN: [
    { section: "Operasional" },
    {
      id: "kotak-masuk",
      label: "Kotak Masuk",
      icon: "inbox",
      href: "/kotak-masuk",
    },
    {
      id: "forum",
      label: "Forum Aspirasi",
      icon: "messageCircle",
      href: "/forum",
    },
    {
      id: "voting",
      label: "Voting Pegawai",
      icon: "award",
      href: "/voting",
    },
    { id: "kb", label: "Basis Pengetahuan", icon: "book", href: "/kb" },
  ],
  SUPERADMIN: [
    { section: "Operasional" },
    {
      id: "kotak-masuk",
      label: "Kotak Masuk",
      icon: "inbox",
      href: "/kotak-masuk",
    },
    {
      id: "forum",
      label: "Forum Aspirasi",
      icon: "messageCircle",
      href: "/forum",
    },
    { id: "analitik", label: "Analitik", icon: "chart", href: "/analitik" },
    {
      id: "kritik-saran",
      label: "Ide dan Masukan",
      icon: "shield",
      href: "/kritik-saran",
    },
    {
      id: "voting",
      label: "Voting Pegawai",
      icon: "award",
      href: "/voting",
    },
    { section: "Manajemen" },
    {
      id: "bidang",
      label: "Bidang",
      icon: "building",
      href: "/bidang",
    },
    {
      id: "pengguna",
      label: "Pengguna",
      icon: "users",
      href: "/pengguna",
    },
    {
      id: "kategori",
      label: "Kategori",
      icon: "tag",
      href: "/kategori",
    },
    { section: "Konten" },
    { id: "kb", label: "Basis Pengetahuan", icon: "book", href: "/kb" },
    {
      id: "laporan",
      label: "Laporan Bulanan",
      icon: "fileText",
      href: "/laporan",
    },
    { section: "Integrasi" },
    {
      id: "notifikasi",
      label: "Notifikasi WhatsApp",
      icon: "bell",
      href: "/notifikasi",
    },
    {
      id: "webhook",
      label: "Webhook Keluar",
      icon: "message",
      href: "/webhook",
    },
  ],
  PIMPINAN: [
    { section: "Analitik & Laporan" },
    { id: "analitik", label: "Analitik", icon: "chart", href: "/analitik" },
    {
      id: "laporan",
      label: "Laporan Bulanan",
      icon: "fileText",
      href: "/laporan",
    },
    { section: "Operasional" },
    {
      id: "kotak-masuk",
      label: "Kotak Masuk",
      icon: "inbox",
      href: "/kotak-masuk",
    },
    {
      id: "forum",
      label: "Forum Aspirasi",
      icon: "messageCircle",
      href: "/forum",
    },
    {
      id: "voting",
      label: "Voting Pegawai",
      icon: "award",
      href: "/voting",
    },
    { id: "kb", label: "Basis Pengetahuan", icon: "book", href: "/kb" },
  ],
};

// Sidebar nav for a specific user. A bidang-scoped PEGAWAI is a ticket handler,
// so surface "Kotak Masuk" for them (the role's base nav otherwise omits it).
export function navFor(role: Role, bidangId: string | null): NavItem[] {
  const base = NAV_BY_ROLE[role];
  if (role !== "PEGAWAI" || !bidangId) return base;
  const inbox: NavLink = {
    id: "kotak-masuk",
    label: "Kotak Masuk",
    icon: "inbox",
    href: "/kotak-masuk",
  };
  // Sisipkan tepat setelah header "Layanan".
  return [base[0], inbox, ...base.slice(1)];
}

export const ROLE_LABEL: Record<Role, string> = {
  PEGAWAI: "Pegawai",
  ADMIN: "Admin",
  SUPERADMIN: "Super Admin",
  PIMPINAN: "Pimpinan",
};

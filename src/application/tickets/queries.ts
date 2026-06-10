import "server-only";

import type { IconName } from "@/presentation/components/icon";
import type { Priority, TicketStatus, TicketEventType } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export type TicketRow = {
  id: string;
  kode: string;
  judul: string;
  status: TicketStatus;
  prioritas: Priority;
  updatedAt: string;
  rating: number | null;
  kategori: { slug: string; label: string; icon: IconName | null; bidangColor: string };
  assignee: { inisial: string | null; nama: string; bidangColor: string | null } | null;
};

export type TicketDetailDTO = TicketRow & {
  deskripsi: string;
  lokasi: string | null;
  ulasan: string | null;
  createdAt: string;
  bidangLabel: string;
  pelaporId: string;
  bidangId: string;
  pelapor: { nama: string; inisial: string | null };
  events: {
    id: string;
    tipe: TicketEventType;
    teks: string;
    createdAt: string;
    user: { nama: string; inisial: string | null } | null;
  }[];
};

const KATEGORI_SELECT = {
  select: { slug: true, label: true, icon: true, bidang: { select: { color: true } } },
} as const;

const ASSIGNEE_SELECT = {
  select: { nama: true, inisial: true, bidang: { select: { color: true } } },
} as const;

type RawKategori = { slug: string; label: string; icon: string | null; bidang: { color: string } };
type RawAssignee = { nama: string; inisial: string | null; bidang: { color: string } | null } | null;

function mapKategori(k: RawKategori): TicketRow["kategori"] {
  return {
    slug: k.slug,
    label: k.label,
    icon: (k.icon as IconName | null) ?? null,
    bidangColor: k.bidang.color,
  };
}

function mapAssignee(a: RawAssignee): TicketRow["assignee"] {
  if (!a) return null;
  return { inisial: a.inisial, nama: a.nama, bidangColor: a.bidang?.color ?? null };
}

/** Scope filter: ADMIN sees only their bidang; null = all bidang (super/pimpinan). */
function bidangScope(bidangId: string | null) {
  return bidangId ? { kategori: { bidangId } } : {};
}

export async function listMyTickets(userId: string): Promise<TicketRow[]> {
  const rows = await prisma.ticket.findMany({
    where: { pelaporId: userId },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true, kode: true, judul: true, status: true, prioritas: true,
      updatedAt: true, rating: true,
      kategori: KATEGORI_SELECT, assignee: ASSIGNEE_SELECT,
    },
  });
  return rows.map((t) => ({
    id: t.id, kode: t.kode, judul: t.judul, status: t.status, prioritas: t.prioritas,
    updatedAt: t.updatedAt.toISOString(), rating: t.rating,
    kategori: mapKategori(t.kategori), assignee: mapAssignee(t.assignee),
  }));
}

export async function listInbox(bidangId: string | null): Promise<TicketRow[]> {
  const rows = await prisma.ticket.findMany({
    where: bidangScope(bidangId),
    orderBy: { updatedAt: "desc" },
    select: {
      id: true, kode: true, judul: true, status: true, prioritas: true,
      updatedAt: true, rating: true,
      kategori: KATEGORI_SELECT, assignee: ASSIGNEE_SELECT,
    },
  });
  return rows.map((t) => ({
    id: t.id, kode: t.kode, judul: t.judul, status: t.status, prioritas: t.prioritas,
    updatedAt: t.updatedAt.toISOString(), rating: t.rating,
    kategori: mapKategori(t.kategori), assignee: mapAssignee(t.assignee),
  }));
}

export async function countMyActive(userId: string): Promise<number> {
  return prisma.ticket.count({ where: { pelaporId: userId, status: { not: "DITUTUP" } } });
}

export async function countInboxOpen(bidangId: string | null): Promise<number> {
  return prisma.ticket.count({ where: { ...bidangScope(bidangId), status: { not: "DITUTUP" } } });
}

export async function inboxStats(bidangId: string | null) {
  const scope = bidangScope(bidangId);
  const [baru, diproses, belumDitugaskan, selesai] = await Promise.all([
    prisma.ticket.count({ where: { ...scope, status: "BARU" } }),
    prisma.ticket.count({ where: { ...scope, status: "DIPROSES" } }),
    prisma.ticket.count({ where: { ...scope, assigneeId: null, status: { not: "DITUTUP" } } }),
    prisma.ticket.count({ where: { ...scope, status: { in: ["SELESAI", "DITUTUP"] } } }),
  ]);
  return { baru, diproses, belumDitugaskan, selesai };
}

/** Category options for the inbox filter (scoped to bidang for ADMIN). */
export async function listKategoriOptions(bidangId: string | null) {
  return prisma.kategori.findMany({
    where: bidangId ? { bidangId } : undefined,
    orderBy: { label: "asc" },
    select: { slug: true, label: true },
  });
}

export type KategoriOption = {
  slug: string;
  label: string;
  deskripsi: string | null;
  icon: IconName | null;
  bidangLabel: string;
  bidangColor: string;
};

/** Active categories with handling-bidang info for the create wizard. */
export async function listAllKategori(): Promise<KategoriOption[]> {
  const rows = await prisma.kategori.findMany({
    where: { aktif: true },
    orderBy: { label: "asc" },
    select: {
      slug: true,
      label: true,
      deskripsi: true,
      icon: true,
      bidang: { select: { label: true, color: true } },
    },
  });
  return rows.map((k) => ({
    slug: k.slug,
    label: k.label,
    deskripsi: k.deskripsi,
    icon: (k.icon as IconName | null) ?? null,
    bidangLabel: k.bidang.label,
    bidangColor: k.bidang.color,
  }));
}

export async function getTicketByKode(kode: string): Promise<TicketDetailDTO | null> {
  const t = await prisma.ticket.findUnique({
    where: { kode },
    select: {
      id: true, kode: true, judul: true, status: true, prioritas: true,
      updatedAt: true, createdAt: true, rating: true, ulasan: true,
      deskripsi: true, lokasi: true, pelaporId: true,
      kategori: { select: { slug: true, label: true, icon: true, bidangId: true, bidang: { select: { label: true, color: true } } } },
      pelapor: { select: { nama: true, inisial: true } },
      assignee: ASSIGNEE_SELECT,
      events: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true, tipe: true, teks: true, createdAt: true,
          user: { select: { nama: true, inisial: true } },
        },
      },
    },
  });
  if (!t) return null;
  return {
    id: t.id, kode: t.kode, judul: t.judul, status: t.status, prioritas: t.prioritas,
    updatedAt: t.updatedAt.toISOString(), createdAt: t.createdAt.toISOString(),
    rating: t.rating, ulasan: t.ulasan, deskripsi: t.deskripsi, lokasi: t.lokasi,
    pelaporId: t.pelaporId, bidangId: t.kategori.bidangId, bidangLabel: t.kategori.bidang.label,
    kategori: {
      slug: t.kategori.slug, label: t.kategori.label,
      icon: (t.kategori.icon as IconName | null) ?? null, bidangColor: t.kategori.bidang.color,
    },
    assignee: mapAssignee(t.assignee),
    pelapor: { nama: t.pelapor.nama, inisial: t.pelapor.inisial },
    events: t.events.map((e) => ({
      id: e.id, tipe: e.tipe, teks: e.teks, createdAt: e.createdAt.toISOString(),
      user: e.user ? { nama: e.user.nama, inisial: e.user.inisial } : null,
    })),
  };
}

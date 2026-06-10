"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/application/auth/session";
import { STATUS_CONFIG } from "@/application/tickets/status";
import type { Priority, TicketStatus } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export type ActionState = { error: string | null; ok?: boolean };

type ActorTicket = {
  id: string;
  kode: string;
  status: TicketStatus;
  pelaporId: string;
  assigneeId: string | null;
  bidangId: string;
};

type Actor = Awaited<ReturnType<typeof requireUser>>;

async function loadTicket(kode: string): Promise<ActorTicket | null> {
  const t = await prisma.ticket.findUnique({
    where: { kode },
    select: {
      id: true,
      kode: true,
      status: true,
      pelaporId: true,
      assigneeId: true,
      kategori: { select: { bidangId: true } },
    },
  });
  if (!t) return null;
  return {
    id: t.id,
    kode: t.kode,
    status: t.status,
    pelaporId: t.pelaporId,
    assigneeId: t.assigneeId,
    bidangId: t.kategori.bidangId,
  };
}

/** Handlers = SUPERADMIN, or ADMIN whose bidang owns the ticket's category. */
function canHandle(user: Actor, ticket: ActorTicket): boolean {
  return (
    user.role === "SUPERADMIN" ||
    (user.role === "ADMIN" && ticket.bidangId === user.bidangId)
  );
}

function revalidateTicket(kode: string) {
  revalidatePath(`/tiket/${kode}`);
  revalidatePath("/kotak-masuk");
  revalidatePath("/tiket-saya");
}

// Allowed admin transitions (forward path). Owner-driven close is separate.
const NEXT_STATUS: Partial<Record<TicketStatus, TicketStatus[]>> = {
  BARU: ["DIPROSES", "TERTUNDA"],
  DIPROSES: ["SELESAI", "TERTUNDA"],
  TERTUNDA: ["DIPROSES"],
};

export async function changeStatusAction(
  kode: string,
  next: TicketStatus,
): Promise<ActionState> {
  const user = await requireUser();
  const ticket = await loadTicket(kode);
  if (!ticket) return { error: "Tiket tidak ditemukan." };
  if (!canHandle(user, ticket)) return { error: "Anda tidak berwenang." };

  const allowed = NEXT_STATUS[ticket.status] ?? [];
  if (!allowed.includes(next)) return { error: "Transisi status tidak valid." };

  await prisma.$transaction([
    prisma.ticket.update({ where: { id: ticket.id }, data: { status: next } }),
    prisma.ticketEvent.create({
      data: {
        ticketId: ticket.id,
        userId: user.id,
        tipe: "STATUS",
        teks: `Status diubah menjadi ${STATUS_CONFIG[next].label}.`,
      },
    }),
  ]);
  revalidateTicket(kode);
  return { error: null, ok: true };
}

export async function assignToMeAction(kode: string): Promise<ActionState> {
  const user = await requireUser();
  const ticket = await loadTicket(kode);
  if (!ticket) return { error: "Tiket tidak ditemukan." };
  if (!canHandle(user, ticket)) return { error: "Anda tidak berwenang." };
  if (ticket.assigneeId) return { error: "Tiket sudah ditugaskan." };

  await prisma.$transaction([
    prisma.ticket.update({ where: { id: ticket.id }, data: { assigneeId: user.id } }),
    prisma.ticketEvent.create({
      data: {
        ticketId: ticket.id,
        userId: user.id,
        tipe: "STATUS",
        teks: `Tiket ditugaskan kepada ${user.name ?? "admin"}.`,
      },
    }),
  ]);
  revalidateTicket(kode);
  return { error: null, ok: true };
}

const replySchema = z.object({ teks: z.string().trim().min(1).max(4000) });

export async function addReplyAction(
  kode: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const ticket = await loadTicket(kode);
  if (!ticket) return { error: "Tiket tidak ditemukan." };

  const isOwner = ticket.pelaporId === user.id;
  if (!isOwner && !canHandle(user, ticket)) return { error: "Anda tidak berwenang." };
  if (ticket.status === "DITUTUP") return { error: "Tiket sudah ditutup." };

  const parsed = replySchema.safeParse({ teks: formData.get("teks") });
  if (!parsed.success) return { error: "Balasan tidak boleh kosong." };

  await prisma.ticketEvent.create({
    data: { ticketId: ticket.id, userId: user.id, tipe: "KOMENTAR", teks: parsed.data.teks },
  });
  revalidateTicket(kode);
  return { error: null, ok: true };
}

const closeSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  ulasan: z.string().trim().max(2000).optional(),
});

export async function closeWithRatingAction(
  kode: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const ticket = await loadTicket(kode);
  if (!ticket) return { error: "Tiket tidak ditemukan." };
  if (ticket.pelaporId !== user.id) return { error: "Hanya pelapor yang dapat menutup tiket." };
  if (ticket.status !== "SELESAI") return { error: "Tiket belum diselesaikan admin." };

  const parsed = closeSchema.safeParse({
    rating: formData.get("rating"),
    ulasan: formData.get("ulasan") ?? undefined,
  });
  if (!parsed.success) return { error: "Beri penilaian 1–5 bintang." };

  await prisma.$transaction([
    prisma.ticket.update({
      where: { id: ticket.id },
      data: { status: "DITUTUP", rating: parsed.data.rating, ulasan: parsed.data.ulasan || null },
    }),
    prisma.ticketEvent.create({
      data: {
        ticketId: ticket.id,
        userId: user.id,
        tipe: "TUTUP",
        teks: `Pelapor mengonfirmasi & menutup tiket dengan rating ${parsed.data.rating}.`,
      },
    }),
  ]);
  revalidateTicket(kode);
  return { error: null, ok: true };
}

const createSchema = z.object({
  judul: z.string().trim().min(5, "Judul minimal 5 karakter.").max(160),
  deskripsi: z.string().trim().min(15, "Deskripsi minimal 15 karakter.").max(4000),
  kategoriSlug: z.string().trim().min(1, "Pilih kategori."),
  prioritas: z.enum(["RENDAH", "SEDANG", "TINGGI", "KRITIS"]),
  lokasi: z.string().trim().max(160).optional(),
});

async function nextKode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `TKT-${year}-`;
  const last = await prisma.ticket.findFirst({
    where: { kode: { startsWith: prefix } },
    orderBy: { kode: "desc" },
    select: { kode: true },
  });
  const n = last ? parseInt(last.kode.slice(prefix.length), 10) + 1 : 1;
  return prefix + String(n).padStart(4, "0");
}

export async function createTicketAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();

  const parsed = createSchema.safeParse({
    judul: formData.get("judul"),
    deskripsi: formData.get("deskripsi"),
    kategoriSlug: formData.get("kategoriSlug"),
    prioritas: formData.get("prioritas"),
    lokasi: formData.get("lokasi") ?? undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }

  const kategori = await prisma.kategori.findUnique({
    where: { slug: parsed.data.kategoriSlug },
    select: { id: true, aktif: true },
  });
  if (!kategori || !kategori.aktif) return { error: "Kategori tidak tersedia." };

  const kode = await nextKode();
  await prisma.ticket.create({
    data: {
      kode,
      judul: parsed.data.judul,
      deskripsi: parsed.data.deskripsi,
      prioritas: parsed.data.prioritas as Priority,
      lokasi: parsed.data.lokasi || null,
      kategoriId: kategori.id,
      pelaporId: user.id,
      events: { create: { tipe: "BUAT", teks: "Tiket dibuat.", userId: user.id } },
    },
  });

  revalidatePath("/tiket-saya");
  revalidatePath("/kotak-masuk");
  redirect(`/tiket/${kode}`);
}

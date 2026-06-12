"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireUser } from "@/application/auth/session";
import {
  resolveAddTicketReplyUseCase,
  resolveAssignTicketUseCase,
  resolveChangeTicketStatusUseCase,
  resolveCloseTicketUseCase,
  resolveCreateTicketUseCase,
} from "@/application/composition/tickets";
import { isAppError } from "@/application/errors";
import type { Actor } from "@/core/auth/Actor";
import type { TicketStatus } from "@/core/entities/enums";
import { createTicketSchema } from "@/shared/validations/ticket.validation";
import type { DomainError } from "@/core/errors";
import { type Result } from "@/shared-kernel/result";

export type ActionState = { error: string | null; ok?: boolean };

// Server Actions are thin controllers now: build the actor from the session,
// delegate to a use case via the composition root, and translate the Result.
async function currentActor(): Promise<Actor> {
  const u = await requireUser();
  return { id: u.id, role: u.role, bidangId: u.bidangId ?? null, name: u.name ?? null };
}

function toState(result: Result<unknown, DomainError>): ActionState {
  return result.ok ? { error: null, ok: true } : { error: result.error.message };
}

function fail(error: unknown): ActionState {
  if (isAppError(error)) return { error: error.message };
  return { error: "Terjadi kesalahan. Coba lagi." };
}

function revalidateTicket(kode: string) {
  revalidatePath(`/tiket/${kode}`);
  revalidatePath("/kotak-masuk");
  revalidatePath("/tiket-saya");
}

export async function changeStatusAction(
  kode: string,
  next: TicketStatus,
): Promise<ActionState> {
  try {
    const actor = await currentActor();
    const result = await resolveChangeTicketStatusUseCase().execute(actor, kode, next);
    if (result.ok) revalidateTicket(kode);
    return toState(result);
  } catch (e) {
    return fail(e);
  }
}

export async function assignToMeAction(kode: string): Promise<ActionState> {
  try {
    const actor = await currentActor();
    const result = await resolveAssignTicketUseCase().execute(actor, kode);
    if (result.ok) revalidateTicket(kode);
    return toState(result);
  } catch (e) {
    return fail(e);
  }
}

export async function addReplyAction(
  kode: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const actor = await currentActor();
    const teks = String(formData.get("teks") ?? "");
    const result = await resolveAddTicketReplyUseCase().execute(actor, kode, teks);
    if (result.ok) revalidateTicket(kode);
    return toState(result);
  } catch (e) {
    return fail(e);
  }
}

export async function closeWithRatingAction(
  kode: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const actor = await currentActor();
    const rating = Number(formData.get("rating"));
    const ulasan = formData.get("ulasan");
    const result = await resolveCloseTicketUseCase().execute(
      actor,
      kode,
      rating,
      typeof ulasan === "string" ? ulasan : null,
    );
    if (result.ok) revalidateTicket(kode);
    return toState(result);
  } catch (e) {
    return fail(e);
  }
}

export async function createTicketAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let kode: string;
  try {
    const actor = await currentActor();
    const parsed = createTicketSchema.safeParse({
      judul: formData.get("judul"),
      deskripsi: formData.get("deskripsi"),
      kategoriSlug: formData.get("kategoriSlug"),
      prioritas: formData.get("prioritas"),
      lokasi: formData.get("lokasi") ?? undefined,
    });
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
    }

    const result = await resolveCreateTicketUseCase().execute({
      ...parsed.data,
      pelaporId: actor.id,
    });
    if (!result.ok) return { error: result.error.message };

    kode = result.value.kode;
    revalidatePath("/tiket-saya");
    revalidatePath("/kotak-masuk");
  } catch (e) {
    return fail(e);
  }
  // redirect() throws NEXT_REDIRECT — must run outside the try/catch.
  redirect(`/tiket/${kode}?created=1`);
}

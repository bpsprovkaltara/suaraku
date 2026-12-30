import type { IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import { PrismaWebhookRepository } from "@/infrastructure/database/repositories/PrismaWebhookRepository";
import { dispatchWebhooks } from "@/infrastructure/webhooks/dispatch";
import { logError } from "@/infrastructure/logging/logger";

/** Jeda acak sebelum webhook "ide/masukan masuk" dikirim: 5 sampai 60 menit. */
export const JEDA_MIN_MS = 5 * 60_000;
export const JEDA_MAKS_MS = 60 * 60_000;

/** Potong waktu ke tengah malam UTC, sama seperti penyimpanan AnonFeedback. */
export function hariSaja(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export type NotifyAnonDeps = {
  repo?: () => IWebhookRepository;
  jadwalkan?: (fn: () => void, ms: number) => void;
  acak?: () => number;
  dispatch?: typeof dispatchWebhooks;
};

/**
 * Best-effort outbound webhook setelah kritik & saran masuk.
 *
 * Payload tetap zero-knowledge (tanpa identitas, tanpa id baris). Waktu kirim
 * juga bisa membuka identitas: kalau webhook berbunyi tepat saat seseorang
 * menekan Kirim, penerima bisa mencocokkannya dengan log lain. Jadi semua
 * waktu di payload dibulatkan ke hari, dan pengiriman ditunda acak 5–60 menit
 * di luar request. Kiriman yang masih menunggu hilang bila server restart;
 * itu sama dengan sifat best-effort webhook ini sebelumnya.
 */
export function notifyAfterAnonFeedbackSubmitted(
  input: { kategoriBebas: string | null; createdAt: Date },
  deps: NotifyAnonDeps = {},
): void {
  const repo = deps.repo ?? (() => new PrismaWebhookRepository());
  const jadwalkan = deps.jadwalkan ?? ((fn, ms) => void setTimeout(fn, ms));
  const acak = deps.acak ?? Math.random;
  const dispatch = deps.dispatch ?? dispatchWebhooks;

  const hari = hariSaja(input.createdAt);
  const jeda = JEDA_MIN_MS + Math.floor(acak() * (JEDA_MAKS_MS - JEDA_MIN_MS));

  jadwalkan(() => {
    dispatch(
      repo(),
      "ANON_MASUK",
      { kategoriBebas: input.kategoriBebas, createdAt: hari.toISOString() },
      { at: hari },
    ).catch((e: unknown) => logError("Gagal dispatch webhook ide/masukan masuk", {}, e));
  }, jeda);
}

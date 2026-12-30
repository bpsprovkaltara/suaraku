import { describe, expect, it } from "bun:test";

import type { IWebhookRepository } from "@/core/repositories/IWebhookRepository";
import {
  JEDA_MAKS_MS,
  JEDA_MIN_MS,
  hariSaja,
  notifyAfterAnonFeedbackSubmitted,
} from "@/application/anon-feedback/notify-after-submit";

const repoKosong = {} as IWebhookRepository;

describe("notifyAfterAnonFeedbackSubmitted", () => {
  it("menunda pengiriman dan membulatkan semua waktu ke hari", async () => {
    const jadwal: Array<{ fn: () => void; ms: number }> = [];
    const kiriman: Array<{ data: Record<string, unknown>; at?: Date }> = [];

    notifyAfterAnonFeedbackSubmitted(
      { kategoriBebas: "Fasilitas", createdAt: new Date("2026-12-30T13:47:21.123Z") },
      {
        repo: () => repoKosong,
        jadwalkan: (fn, ms) => jadwal.push({ fn, ms }),
        acak: () => 0.5,
        dispatch: async (_repo, event, data, opts) => {
          expect(event).toBe("ANON_MASUK");
          kiriman.push({ data, at: opts?.at });
          return { sent: 1, failed: 0 };
        },
      },
    );

    // Belum ada yang dikirim sebelum jedanya lewat.
    expect(kiriman).toHaveLength(0);
    expect(jadwal).toHaveLength(1);
    expect(jadwal[0].ms).toBeGreaterThanOrEqual(JEDA_MIN_MS);
    expect(jadwal[0].ms).toBeLessThan(JEDA_MAKS_MS);

    jadwal[0].fn();
    await Promise.resolve();
    expect(kiriman).toHaveLength(1);
    expect(kiriman[0].data).toEqual({
      kategoriBebas: "Fasilitas",
      createdAt: "2026-12-30T00:00:00.000Z",
    });
    expect(kiriman[0].at?.toISOString()).toBe("2026-12-30T00:00:00.000Z");
  });

  it("jeda selalu di antara batas bawah dan atas", () => {
    for (const r of [0, 0.999999]) {
      let ms = -1;
      notifyAfterAnonFeedbackSubmitted(
        { kategoriBebas: null, createdAt: new Date() },
        { repo: () => repoKosong, jadwalkan: (_fn, m) => (ms = m), acak: () => r },
      );
      expect(ms).toBeGreaterThanOrEqual(JEDA_MIN_MS);
      expect(ms).toBeLessThan(JEDA_MAKS_MS);
    }
  });

  it("kegagalan dispatch tidak dilempar keluar", async () => {
    let fn: () => void = () => {};
    notifyAfterAnonFeedbackSubmitted(
      { kategoriBebas: null, createdAt: new Date() },
      {
        repo: () => repoKosong,
        jadwalkan: (f) => (fn = f),
        dispatch: async () => {
          throw new Error("db mati");
        },
      },
    );
    expect(() => fn()).not.toThrow();
    await new Promise((r) => setTimeout(r, 0));
  });

  it("hariSaja memotong ke tengah malam UTC", () => {
    expect(hariSaja(new Date("2026-12-30T23:59:59.999Z")).toISOString()).toBe(
      "2026-12-30T00:00:00.000Z",
    );
  });
});

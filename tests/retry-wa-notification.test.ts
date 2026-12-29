import { describe, expect, it } from "bun:test";

import { WaNotification, type WaNotificationProps } from "@/core/entities/WaNotification";
import type { WaStatus } from "@/core/entities/enums";
import type { INotifier, SendNotificationInput } from "@/core/ports/INotifier";
import type { IWaNotificationRepository } from "@/core/repositories/IWaNotificationRepository";
import { RetryWaNotification } from "@/core/use-cases/notifications/RetryWaNotification";
import { assertErr, assertOk } from "./helpers/assert-result";

function row(overrides: Partial<WaNotificationProps>): WaNotification {
  return WaNotification.create({
    id: "wa-1",
    reminderId: "rem-old",
    phone: null,
    menaraPegawaiId: "peg-1",
    topic: "Layanan Tiket",
    message: "Tiket diproses",
    status: "FAILED",
    idempotencyKey: "suaraku:tiket:t-1:a1",
    lastError: "unknown_user",
    sentAt: null,
    ticketId: "t-1",
    recipientUserId: "a1",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });
}

function build(existing: WaNotification | null, fail = false) {
  const sent: SendNotificationInput[] = [];
  const updates: Array<{ id: string; reminderId?: string; status?: WaStatus; error?: string }> = [];
  const repo = {
    findById: async () => existing,
    resetForRetry: async (id: string, idempotencyKey: string) =>
      WaNotification.create({ ...existing!.toJSON(), id, idempotencyKey, reminderId: null }),
    setReminderId: async (id: string, reminderId: string, status: WaStatus) => {
      updates.push({ id, reminderId, status });
    },
    markFailed: async (id: string, error: string) => {
      updates.push({ id, error });
    },
  } as unknown as IWaNotificationRepository;
  const notifier: INotifier = {
    send: async (input) => {
      sent.push(input);
      if (fail) throw new Error("Enqueue notifikasi gagal: unknown_user");
      return { id: "rem-new", status: "queued" };
    },
  };
  return { uc: new RetryWaNotification(repo, notifier, "https://suaraku.test/"), sent, updates };
}

describe("RetryWaNotification", () => {
  it("mengirim ulang ke ID Menara yang sama dengan topik tersimpan", async () => {
    const { uc, sent, updates } = build(row({}));
    const res = await uc.execute("wa-1");

    assertOk(res);
    expect(res.value).toEqual({ id: "wa-1", status: "QUEUED", reminderId: "rem-new" });
    expect(sent[0].recipient).toEqual({ menaraPegawaiId: "peg-1" });
    expect(sent[0].topic).toBe("Layanan Tiket");
    expect(sent[0].priority).toBe("urgent");
    expect(sent[0].idempotencyKey).toMatch(/^suaraku:tiket:t-1:a1:retry:\d+$/);
    expect(sent[0].callbackUrl).toBe("https://suaraku.test/api/webhooks/new-reminder");
    expect(updates).toEqual([{ id: "wa-1", reminderId: "rem-new", status: "QUEUED" }]);
  });

  it("baris lama tanpa ID Menara dikirim ulang lewat nomornya, topik bawaan", async () => {
    const { uc, sent } = build(row({ menaraPegawaiId: null, phone: "081234", topic: null, status: "EXPIRED" }));
    assertOk(await uc.execute("wa-1"));
    expect(sent[0].recipient).toEqual({ phone: "081234" });
    expect(sent[0].topic).toBe("Layanan Tiket");
  });

  it("gagal enqueue: baris ditandai gagal dan galat dikembalikan", async () => {
    const { uc, updates } = build(row({}), true);
    const res = await uc.execute("wa-1");
    assertErr(res);
    expect(res.error.message).toContain("unknown_user");
    expect(updates).toEqual([{ id: "wa-1", error: "Enqueue notifikasi gagal: unknown_user" }]);
  });

  it("menolak notifikasi yang tidak gagal dan yang tidak ada", async () => {
    const queued = build(row({ status: "QUEUED" }));
    assertErr(await queued.uc.execute("wa-1"));
    expect(queued.sent).toHaveLength(0);
    assertErr(await build(null).uc.execute("wa-x"));
  });
});

describe("WaNotification", () => {
  it("wajib punya ID Menara atau nomor", () => {
    expect(() => row({ menaraPegawaiId: null, phone: null })).toThrow("Penerima");
    expect(() => row({ menaraPegawaiId: "  ", phone: "" })).toThrow("Penerima");
  });

  it("pesan sensitif yang tidak disimpan tidak bisa dikirim ulang", async () => {
    const { uc, sent } = build(row({ message: "[isi pesan disembunyikan]" }));
    const res = await uc.execute("wa-1");
    assertErr(res);
    expect(res.error.message).toContain("sensitif");
    expect(sent).toHaveLength(0);
  });
});

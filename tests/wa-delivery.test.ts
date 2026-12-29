import { describe, expect, it } from "bun:test";

import {
  coerceWaStatus,
  waCallbackUrl,
  waTargetFor,
} from "@/core/services/notifications/wa-delivery";

describe("waTargetFor", () => {
  it("mengutamakan ID Menara dan tidak membawa nomor", () => {
    expect(waTargetFor({ id: "u1", menaraPegawaiId: " peg-1 ", nomorWa: "0812" })).toEqual({
      userId: "u1",
      recipient: { menaraPegawaiId: "peg-1" },
      menaraPegawaiId: "peg-1",
      phone: null,
    });
  });

  it("akun lokal memakai nomor, dan null bila tidak ada keduanya", () => {
    expect(waTargetFor({ id: "u2", menaraPegawaiId: null, nomorWa: " 0812 " })?.recipient).toEqual({
      phone: "0812",
    });
    expect(waTargetFor({ id: "u3", menaraPegawaiId: "  ", nomorWa: "" })).toBeNull();
  });
});

describe("waCallbackUrl & coerceWaStatus", () => {
  it("membangun URL callback tanpa garis miring ganda, kosong bila tanpa base", () => {
    expect(waCallbackUrl("https://suaraku.test//")).toBe("https://suaraku.test/api/webhooks/new-reminder");
    expect(waCallbackUrl("")).toBeUndefined();
  });

  it("status asing jatuh ke QUEUED", () => {
    expect(coerceWaStatus("sent")).toBe("SENT");
    expect(coerceWaStatus("ACCEPTED")).toBe("QUEUED");
  });
});

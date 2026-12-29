import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";

import { stubEnv, unstubAllEnvs } from "./helpers/bun-compat";

const record = mock(async () => ({ ok: true, value: undefined }));

mock.module("@/application/composition/notifications", () => ({
  resolveRecordWaDeliveryStatusUseCase: () => ({ execute: record }),
}));

const { POST } = await import("@/app/api/webhooks/new-reminder/route");

const BODY = JSON.stringify({ id: "rem-1", phone: "6281234", status: "SENT", sentAt: null });

function sign(body: string, secret: string) {
  return `sha256=${createHmac("sha256", secret).update(body, "utf8").digest("hex")}`;
}

function request(signature?: string) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (signature) headers["x-signature"] = signature;
  return new NextRequest("http://localhost:3003/api/webhooks/new-reminder", {
    method: "POST",
    headers,
    body: BODY,
  });
}

beforeEach(() => {
  record.mockClear();
  stubEnv("NEW_REMINDER_WEBHOOK_SECRET", "whsec_suaraku");
  stubEnv("REMINDER_WEBHOOK_SECRET", "secret-lama");
});

afterEach(() => unstubAllEnvs());

describe("POST /api/webhooks/new-reminder", () => {
  it("menerima callback bertanda tangan secret profil aplikasi", async () => {
    const res = await POST(request(sign(BODY, "whsec_suaraku")));
    expect(res.status).toBe(200);
    expect(record).toHaveBeenCalledWith({ reminderId: "rem-1", status: "SENT", sentAt: null, error: null });
  });

  it("selama peralihan, menerima callback bertanda tangan secret lama", async () => {
    const res = await POST(request(sign(BODY, "secret-lama")));
    expect(res.status).toBe(200);
  });

  it("menolak tanda tangan lain atau tanpa tanda tangan", async () => {
    expect((await POST(request(sign(BODY, "lain")))).status).toBe(401);
    expect((await POST(request())).status).toBe(401);
    expect(record).not.toHaveBeenCalled();
  });

  it("menolak semua callback bila tidak ada secret yang disetel", async () => {
    stubEnv("NEW_REMINDER_WEBHOOK_SECRET", "");
    stubEnv("REMINDER_WEBHOOK_SECRET", "");
    expect((await POST(request(sign(BODY, "")))).status).toBe(401);
  });
});

import { createHmac } from "node:crypto";
import { describe, it, expect } from "bun:test";

import { verifyWebhookSignature } from "@/infrastructure/notifications/verify-webhook-signature";

const SECRET = "shared-secret";

function sign(body: string, secret = SECRET): string {
  return `sha256=${createHmac("sha256", secret).update(body, "utf8").digest("hex")}`;
}

describe("verifyWebhookSignature", () => {
  const body = JSON.stringify({ id: "clx", status: "SENT" });

  it("terima signature valid", () => {
    expect(verifyWebhookSignature(body, sign(body), SECRET)).toBe(true);
  });

  it("tolak signature dari secret berbeda", () => {
    expect(verifyWebhookSignature(body, sign(body, "secret-lain"), SECRET)).toBe(false);
  });

  it("tolak body yang dimodifikasi", () => {
    const tampered = JSON.stringify({ id: "clx", status: "FAILED" });
    expect(verifyWebhookSignature(tampered, sign(body), SECRET)).toBe(false);
  });

  it("tolak header kosong atau secret kosong", () => {
    expect(verifyWebhookSignature(body, null, SECRET)).toBe(false);
    expect(verifyWebhookSignature(body, sign(body), "")).toBe(false);
  });
});

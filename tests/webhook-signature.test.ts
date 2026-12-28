import { createHmac } from "node:crypto";
import { describe, it, expect } from "bun:test";

import {
  verifyWebhookSignature,
  verifyWebhookSignatureAny,
} from "@/infrastructure/notifications/verify-webhook-signature";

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

describe("verifyWebhookSignatureAny", () => {
  const body = JSON.stringify({ id: "clx", status: "SENT" });

  it("terima tanda tangan dari secret profil aplikasi maupun secret lama", () => {
    const secrets = ["whsec_baru", "secret-lama"];
    expect(verifyWebhookSignatureAny(body, sign(body, "whsec_baru"), secrets)).toBe(true);
    expect(verifyWebhookSignatureAny(body, sign(body, "secret-lama"), secrets)).toBe(true);
  });

  it("tolak secret lain dan daftar secret kosong", () => {
    expect(verifyWebhookSignatureAny(body, sign(body, "lain"), ["whsec_baru"])).toBe(false);
    expect(verifyWebhookSignatureAny(body, sign(body), [])).toBe(false);
  });
});

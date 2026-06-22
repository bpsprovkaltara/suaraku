import { createHmac, timingSafeEqual } from "node:crypto";

// Verifikasi tanda tangan callback new-reminder.
// Header: `X-Signature: sha256=<hmac_hex>`, dihitung HMAC-SHA256(secret, rawBody).
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): boolean {
  if (!signatureHeader || !secret) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;
  if (signatureHeader.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(signatureHeader), Buffer.from(expected));
}

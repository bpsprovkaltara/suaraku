import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

import { AuthenticationError } from "@/application/errors";

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/**
 * Validasi header `x-cron-secret` dengan perbandingan constant-time.
 * Fail-closed: bila `CRON_SECRET` kosong/tidak disetel, semua request ditolak.
 */
export function isValidCronSecret(
  headerValue: string | null,
  expected = process.env.CRON_SECRET,
): boolean {
  if (!expected || expected.trim() === "" || !headerValue) {
    return false;
  }
  return timingSafeEqual(sha256(headerValue), sha256(expected));
}

export function requireCronSecret(req: NextRequest): void {
  if (!isValidCronSecret(req.headers.get("x-cron-secret"))) {
    throw new AuthenticationError("Tidak terautentikasi.");
  }
}

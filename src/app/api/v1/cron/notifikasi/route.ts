import type { NextRequest } from "next/server";

import {
  resolveKirimKirimanTertunda,
  resolveProsesKonfirmasiTiket,
} from "@/application/composition/notifikasi";
import { ok, requireCronSecret, unwrap, withErrorMapping } from "@/interface-adapters/http";

// Endpoint cron notifikasi (disarankan tiap menit): pengingat konfirmasi dan
// tutup otomatis tiket SELESAI, lalu kirim isi outbox yang jatuh tempo (push,
// WA, dan WA balasan yang belum dibaca setelah 60 menit). Hanya menerima
// `x-cron-secret` (fail-closed). Aman dipanggil berulang.
export const POST = withErrorMapping(async (req: NextRequest) => {
  requireCronSecret(req);
  const konfirmasi = unwrap(await resolveProsesKonfirmasiTiket().execute());
  const kirim = unwrap(await resolveKirimKirimanTertunda().execute());
  return ok({ konfirmasi, kirim });
});

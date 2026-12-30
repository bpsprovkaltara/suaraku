import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";

import { assertSafeWebhookUrl, hostTanpaKurung, isPrivateIp } from "@/shared-kernel/safe-webhook-url";

export type LookupAlamat = (host: string) => Promise<Array<{ address: string }>>;

export type PostWebhookDeps = {
  lookup?: LookupAlamat;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

const lookupBawaan: LookupAlamat = (host) => dnsLookup(host, { all: true, verbatim: true });

/**
 * Pastikan semua alamat hasil DNS untuk host URL adalah alamat publik. Nama
 * seperti `db` (service Docker) atau domain yang sengaja menunjuk ke 10.x lolos
 * dari pemeriksaan teks URL, jadi hasil resolusinya yang dicek di sini.
 */
export async function assertResolusiPublik(
  url: URL,
  lookup: LookupAlamat = lookupBawaan,
): Promise<void> {
  const host = hostTanpaKurung(url.hostname);
  if (isIP(host)) return; // literal IP sudah dicek assertSafeWebhookUrl
  let alamat: Array<{ address: string }>;
  try {
    alamat = await lookup(host);
  } catch {
    throw new Error("Host webhook tidak dapat di-resolve.");
  }
  if (alamat.length === 0) throw new Error("Host webhook tidak dapat di-resolve.");
  if (alamat.some((a) => isPrivateIp(a.address))) {
    throw new Error("URL webhook tidak boleh mengarah ke IP privat.");
  }
}

/**
 * Kirim POST JSON ke webhook yang dikonfigurasi admin dengan perlindungan SSRF:
 * cek teks URL, cek hasil DNS, dan jangan ikuti redirect (redirect bisa
 * membawa request ke 169.254.169.254 atau host internal lain).
 *
 * Batasan: resolusi DNS dan koneksi fetch terjadi terpisah, jadi DNS rebinding
 * dengan TTL sangat pendek masih mungkin; pengelolaan webhook sendiri hanya
 * untuk SUPERADMIN.
 */
export async function postWebhookAman(
  rawUrl: string,
  payload: unknown,
  deps: PostWebhookDeps = {},
): Promise<Response> {
  const url = assertSafeWebhookUrl(rawUrl);
  await assertResolusiPublik(url, deps.lookup);

  const res = await (deps.fetchImpl ?? fetch)(url.toString(), {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "Suaraku-Webhook/1.0" },
    body: JSON.stringify(payload),
    redirect: "manual",
    signal: AbortSignal.timeout(deps.timeoutMs ?? 8_000),
  });

  if (res.type === "opaqueredirect" || (res.status >= 300 && res.status < 400)) {
    throw new Error("Endpoint webhook mengalihkan (redirect); redirect tidak diikuti.");
  }
  return res;
}

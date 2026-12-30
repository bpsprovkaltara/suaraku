import { isIP } from "node:net";

/**
 * Tolak URL webhook yang bisa mengarah ke jaringan lokal/privat/metadata (SSRF).
 * Pemeriksaan ini hanya melihat teks URL; untuk pengiriman sungguhan pakai
 * `postWebhookAman` (safe-webhook-post.ts), yang juga memeriksa hasil DNS dan
 * tidak mengikuti redirect.
 */
export function assertSafeWebhookUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("URL webhook tidak valid.");
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("URL webhook harus http(s).");
  }

  // Prefer HTTPS in production; still allow http for local lab only.
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("URL webhook produksi harus HTTPS.");
  }

  if (url.username || url.password) {
    throw new Error("URL webhook tidak boleh memuat kredensial.");
  }

  const host = hostTanpaKurung(url.hostname.toLowerCase()).replace(/\.$/, "");
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("URL webhook tidak boleh mengarah ke host lokal.");
  }

  if (host === "metadata.google.internal") {
    throw new Error("URL webhook diblokir (metadata).");
  }

  if (isIP(host) && isPrivateIp(host)) {
    throw new Error("URL webhook tidak boleh mengarah ke IP privat.");
  }

  return url;
}

/** `new URL("http://[::1]/").hostname` bernilai "[::1]"; buang kurungnya. */
export function hostTanpaKurung(hostname: string): string {
  return hostname.startsWith("[") && hostname.endsWith("]") ? hostname.slice(1, -1) : hostname;
}

/**
 * True bila alamat IP (v4 atau v6) bukan alamat internet publik: loopback,
 * privat, link-local/metadata, CGNAT, dokumentasi, multicast, dan bentuk IPv6
 * yang membungkus IPv4 (::ffff:a.b.c.d, NAT64) dicek terhadap IPv4-nya.
 * Alamat yang tidak bisa diurai dianggap tidak aman.
 */
export function isPrivateIp(ip: string): boolean {
  const kind = isIP(ip);
  if (kind === 4) return isPrivateIpv4(ip);
  if (kind === 6) return isPrivateIpv6(ip);
  return true;
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true; // "this" network
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64/10
  if (a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local + metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // 192.0.0/24, 192.0.2/24
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark 198.18/15
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a >= 224) return true; // multicast + reserved + broadcast
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const h = expandIpv6(ip);
  if (!h) return true;

  const allZeroUntil = (n: number) => h.slice(0, n).every((x) => x === 0);

  // :: dan ::1
  if (allZeroUntil(7) && (h[7] === 0 || h[7] === 1)) return true;
  // IPv4-mapped ::ffff:a.b.c.d → nilai IPv4-nya yang menentukan.
  if (allZeroUntil(5) && h[5] === 0xffff) return isPrivateIpv4(ipv4Dari(h[6], h[7]));
  // IPv4-compatible (usang) ::a.b.c.d
  if (allZeroUntil(6)) return true;
  // NAT64 64:ff9b::/96 → IPv4 di 32 bit terakhir.
  if (h[0] === 0x64 && h[1] === 0xff9b && h.slice(2, 6).every((x) => x === 0)) {
    return isPrivateIpv4(ipv4Dari(h[6], h[7]));
  }
  if ((h[0] & 0xfe00) === 0xfc00) return true; // unique local fc00::/7
  if ((h[0] & 0xffc0) === 0xfe80) return true; // link-local fe80::/10
  if ((h[0] & 0xffc0) === 0xfec0) return true; // site-local (usang) fec0::/10
  if ((h[0] & 0xff00) === 0xff00) return true; // multicast ff00::/8
  if (h[0] === 0x2001 && h[1] === 0x0db8) return true; // dokumentasi
  return false;
}

function ipv4Dari(hi: number, lo: number): string {
  return [hi >> 8, hi & 0xff, lo >> 8, lo & 0xff].join(".");
}

/** Uraikan IPv6 (termasuk bentuk "::" dan ekor IPv4) menjadi 8 hextet. */
function expandIpv6(raw: string): number[] | null {
  let ip = raw.toLowerCase();
  const zone = ip.indexOf("%");
  if (zone !== -1) ip = ip.slice(0, zone);

  // Ubah ekor dotted IPv4 menjadi dua hextet.
  const lastColon = ip.lastIndexOf(":");
  const tail = ip.slice(lastColon + 1);
  if (tail.includes(".")) {
    if (isIP(tail) !== 4) return null;
    const [a, b, c, d] = tail.split(".").map(Number);
    ip = `${ip.slice(0, lastColon + 1)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }

  const halves = ip.split("::");
  if (halves.length > 2) return null;
  const parse = (s: string) => (s === "" ? [] : s.split(":"));
  const head = parse(halves[0]);
  const rest = halves.length === 2 ? parse(halves[1]) : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;

  const fill = halves.length === 2 ? Array<string>(missing).fill("0") : [];
  const groups = [...head, ...fill, ...rest];
  if (groups.length !== 8) return null;
  const out = groups.map((g) => (/^[0-9a-f]{1,4}$/.test(g) ? parseInt(g, 16) : NaN));
  return out.some(Number.isNaN) ? null : out;
}

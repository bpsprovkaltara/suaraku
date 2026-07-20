import { isIP } from "node:net";

/** Reject URLs that could hit private/metadata networks (SSRF). HTTPS preferred. */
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

  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    throw new Error("URL webhook tidak boleh mengarah ke host lokal.");
  }

  // Block link-local / metadata endpoints by hostname.
  if (host === "metadata.google.internal" || host === "169.254.169.254") {
    throw new Error("URL webhook diblokir (metadata).");
  }

  if (isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error("URL webhook tidak boleh mengarah ke IP privat.");
    }
  }

  return url;
}

function isPrivateIp(ip: string): boolean {
  // IPv4
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(ip);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a === 10) return true;
    if (a === 127) return true;
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }
  // IPv6 local/link
  const lower = ip.toLowerCase();
  return (
    lower === "::1" ||
    lower.startsWith("fc") ||
    lower.startsWith("fd") ||
    lower.startsWith("fe80:")
  );
}

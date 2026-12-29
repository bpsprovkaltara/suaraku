import { createSign } from "node:crypto";

import type { HasilKirimPush, IPushSender, KirimPushInput } from "@/core/ports/IPushSender";
import { logError } from "@/infrastructure/logging/logger";
import { readFirebaseServerConfig, type FirebaseServerConfig } from "./firebase-config";

const SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const TOKEN_URL = "https://oauth2.googleapis.com/token";

type TokenCache = { token: string; kedaluwarsa: number };
let cache: TokenCache | null = null;

function base64url(input: string | Buffer): string {
  return Buffer.from(input).toString("base64url");
}

// JWT RS256 untuk OAuth2 akun layanan Google (tanpa pustaka tambahan).
export function buatJwtAkunLayanan(config: FirebaseServerConfig, nowSec: number): string {
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const klaim = base64url(
    JSON.stringify({ iss: config.clientEmail, scope: SCOPE, aud: TOKEN_URL, iat: nowSec, exp: nowSec + 3600 }),
  );
  const isi = `${header}.${klaim}`;
  const tanda = createSign("RSA-SHA256").update(isi).sign(config.privateKey);
  return `${isi}.${base64url(tanda)}`;
}

// Pengirim push lewat FCM HTTP v1, menargetkan Firebase Installation ID (fid).
// Pesan berupa data saja; service worker /m yang menampilkannya, sehingga
// ketukan bisa menandai notifikasi sudah dibaca.
export class FcmPushSender implements IPushSender {
  constructor(
    private readonly config: FirebaseServerConfig | null = readFirebaseServerConfig(),
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly nowMs: () => number = () => Date.now(),
    private readonly timeoutMs = 10_000,
  ) {}

  aktif(): boolean {
    return this.config !== null;
  }

  async kirim(input: KirimPushInput): Promise<HasilKirimPush> {
    if (!this.config) return { ok: false, tidakTerdaftar: false, kode: "push_belum_diatur" };

    let token: string;
    try {
      token = await this.aksesToken(this.config);
    } catch (e) {
      logError("Gagal mengambil token akses Firebase", {}, e);
      return { ok: false, tidakTerdaftar: false, kode: "oauth_gagal" };
    }

    let res: Response;
    try {
      res = await this.fetchImpl(
        `https://fcm.googleapis.com/v1/projects/${this.config.projectId}/messages:send`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            message: {
              fid: input.fid,
              data: {
                judul: input.judul,
                teks: input.teks,
                tautan: input.tautan,
                notificationId: input.notificationId ?? "",
              },
              webpush: { headers: { Urgency: "high", TTL: "86400" } },
              android: { priority: "HIGH", ttl: "86400s" },
            },
          }),
          signal: AbortSignal.timeout(this.timeoutMs),
          redirect: "error",
          cache: "no-store",
        },
      );
    } catch {
      return { ok: false, tidakTerdaftar: false, kode: "fcm_tidak_terjangkau" };
    }

    if (res.ok) return { ok: true };
    const json = (await res.json().catch(() => null)) as
      | { error?: { status?: unknown; details?: { errorCode?: unknown }[] } }
      | null;
    const errorCode = json?.error?.details?.find((d) => typeof d.errorCode === "string")?.errorCode;
    const kode = typeof errorCode === "string" ? errorCode : `HTTP ${res.status}`;
    if (res.status === 401) cache = null;
    // UNREGISTERED (404): perangkat tidak berlaku lagi dan boleh dihapus.
    const tidakTerdaftar = res.status === 404 || kode === "UNREGISTERED";
    return { ok: false, tidakTerdaftar, kode };
  }

  private async aksesToken(config: FirebaseServerConfig): Promise<string> {
    const now = this.nowMs();
    if (cache && cache.kedaluwarsa - 60_000 > now) return cache.token;

    const assertion = buatJwtAkunLayanan(config, Math.floor(now / 1000));
    const res = await this.fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
      signal: AbortSignal.timeout(this.timeoutMs),
      redirect: "error",
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as { access_token?: unknown; expires_in?: unknown } | null;
    if (!res.ok || typeof json?.access_token !== "string") throw new Error(`OAuth HTTP ${res.status}`);
    const detik = typeof json.expires_in === "number" ? json.expires_in : 3600;
    cache = { token: json.access_token, kedaluwarsa: now + detik * 1000 };
    return cache.token;
  }
}

/** Hanya untuk tes: kosongkan cache token akses. */
export function _resetTokenCache(): void {
  cache = null;
}

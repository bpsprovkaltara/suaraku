import { generateKeyPairSync, createVerify } from "node:crypto";
import { beforeEach, describe, expect, it, mock } from "bun:test";

import {
  konfigurasiPushKlien,
  readFirebaseServerConfig,
  readFirebaseWebConfig,
} from "@/infrastructure/push/firebase-config";
import { _resetTokenCache, buatJwtAkunLayanan, FcmPushSender } from "@/infrastructure/push/FcmPushSender";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

const config = { projectId: "suaraku-test", clientEmail: "push@suaraku-test.iam.gserviceaccount.com", privateKey };
const NOW = 1_800_000_000_000;
const input = { fid: "fid-1234567890", judul: "Tiket baru TKT-1", teks: "Prioritas Tinggi", tautan: "/tiket/TKT-1", notificationId: "n-1" };

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function fetchPalsu(fcm: () => Response) {
  return mock(async (url: string | URL | Request) =>
    String(url).startsWith("https://oauth2.googleapis.com") ? json(200, { access_token: "akses-1", expires_in: 3600 }) : fcm(),
  );
}

beforeEach(() => _resetTokenCache());

describe("buatJwtAkunLayanan", () => {
  it("menandatangani klaim akun layanan dengan RS256", () => {
    const jwt = buatJwtAkunLayanan(config, 1000);
    const [h, k, t] = jwt.split(".");
    expect(JSON.parse(Buffer.from(h!, "base64url").toString())).toEqual({ alg: "RS256", typ: "JWT" });
    expect(JSON.parse(Buffer.from(k!, "base64url").toString())).toEqual({
      iss: config.clientEmail,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: 1000,
      exp: 4600,
    });
    const sah = createVerify("RSA-SHA256").update(`${h}.${k}`).verify(publicKey, Buffer.from(t!, "base64url"));
    expect(sah).toBe(true);
  });
});

describe("FcmPushSender", () => {
  it("tidak aktif tanpa konfigurasi", async () => {
    const sender = new FcmPushSender(null);
    expect(sender.aktif()).toBe(false);
    expect(await sender.kirim(input)).toEqual({ ok: false, tidakTerdaftar: false, kode: "push_belum_diatur" });
  });

  it("mengirim pesan data ke fid lewat FCM HTTP v1 dan menyimpan token akses", async () => {
    const f = fetchPalsu(() => json(200, { name: "projects/suaraku-test/messages/1" }));
    const sender = new FcmPushSender(config, f as unknown as typeof fetch, () => NOW);
    expect(sender.aktif()).toBe(true);
    expect(await sender.kirim(input)).toEqual({ ok: true });
    expect(await sender.kirim(input)).toEqual({ ok: true });

    const panggilan = f.mock.calls.map((c) => String(c[0]));
    expect(panggilan.filter((u) => u.startsWith("https://oauth2"))).toHaveLength(1);
    const [url, init] = f.mock.calls[1]! as unknown as [string, RequestInit];
    expect(url).toBe("https://fcm.googleapis.com/v1/projects/suaraku-test/messages:send");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer akses-1");
    const body = JSON.parse(String(init.body));
    expect(body.message.fid).toBe("fid-1234567890");
    expect(body.message.notification).toBeUndefined();
    expect(body.message.data).toEqual({
      judul: "Tiket baru TKT-1",
      teks: "Prioritas Tinggi",
      tautan: "/tiket/TKT-1",
      notificationId: "n-1",
    });
  });

  it("404 UNREGISTERED → perangkat tidak terdaftar", async () => {
    const f = fetchPalsu(() =>
      json(404, { error: { status: "NOT_FOUND", details: [{ "@type": "x", errorCode: "UNREGISTERED" }] } }),
    );
    const res = await new FcmPushSender(config, f as unknown as typeof fetch, () => NOW).kirim(input);
    expect(res).toEqual({ ok: false, tidakTerdaftar: true, kode: "UNREGISTERED" });
  });

  it("galat lain bersifat sementara dan 401 mengosongkan token akses", async () => {
    let status = 503;
    const f = fetchPalsu(() => json(status, {}));
    const sender = new FcmPushSender(config, f as unknown as typeof fetch, () => NOW);
    expect(await sender.kirim(input)).toEqual({ ok: false, tidakTerdaftar: false, kode: "HTTP 503" });
    status = 401;
    await sender.kirim(input);
    status = 200;
    await sender.kirim(input);
    expect(f.mock.calls.filter((c) => String(c[0]).startsWith("https://oauth2"))).toHaveLength(2);
  });

  it("OAuth atau jaringan gagal → galat sementara", async () => {
    const oauthGagal = mock(async () => json(400, { error: "invalid_grant" }));
    expect(await new FcmPushSender(config, oauthGagal as unknown as typeof fetch, () => NOW).kirim(input)).toEqual({
      ok: false,
      tidakTerdaftar: false,
      kode: "oauth_gagal",
    });

    _resetTokenCache();
    const putus = mock(async (url: string) => {
      if (url.startsWith("https://oauth2")) return json(200, { access_token: "a" });
      throw new TypeError("fetch failed");
    });
    expect(await new FcmPushSender(config, putus as unknown as typeof fetch, () => NOW).kirim(input)).toEqual({
      ok: false,
      tidakTerdaftar: false,
      kode: "fcm_tidak_terjangkau",
    });
  });
});

describe("firebase-config", () => {
  const server = {
    FIREBASE_PROJECT_ID: "suaraku-test",
    FIREBASE_CLIENT_EMAIL: "push@suaraku-test.iam.gserviceaccount.com",
    FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----",
  };
  const web = {
    FIREBASE_WEB_API_KEY: "kunci-web",
    FIREBASE_WEB_APP_ID: "1:2:web:3",
    FIREBASE_MESSAGING_SENDER_ID: "2",
    FIREBASE_VAPID_KEY: "vapid",
  };

  it("membaca kredensial server dan mengubah \\n literal menjadi baris baru", () => {
    expect(readFirebaseServerConfig(server)?.privateKey).toBe("-----BEGIN PRIVATE KEY-----\nABC\n-----END PRIVATE KEY-----");
  });

  it("menolak kredensial yang tidak lengkap atau janggal", () => {
    expect(readFirebaseServerConfig({ ...server, FIREBASE_CLIENT_EMAIL: "" })).toBeNull();
    expect(readFirebaseServerConfig({ ...server, FIREBASE_PROJECT_ID: "Bukan Id!" })).toBeNull();
    expect(readFirebaseServerConfig({ ...server, FIREBASE_PRIVATE_KEY: "rahasia" })).toBeNull();
  });

  it("konfigurasi klien hanya ada bila server dan web lengkap", () => {
    expect(readFirebaseWebConfig(web)).toBeNull();
    expect(readFirebaseWebConfig({ ...server, ...web })).toEqual({
      apiKey: "kunci-web",
      projectId: "suaraku-test",
      appId: "1:2:web:3",
      messagingSenderId: "2",
      vapidKey: "vapid",
    });
    expect(konfigurasiPushKlien({ FIREBASE_PROJECT_ID: "suaraku-test", ...web })).toBeNull();
    expect(konfigurasiPushKlien({ ...server, ...web })?.vapidKey).toBe("vapid");
  });
});

/** Server OIDC Accounts tiruan: discovery, token (client_secret_basic + PKCE S256), dan JWKS. */
import { createHash, randomUUID } from "node:crypto";
import { exportJWK, generateKeyPair, SignJWT, type CryptoKey } from "jose";

export const CLIENT_ID = "suaraku";
export const CLIENT_SECRET = "rahasia-klien-uji";

type Klaim = Record<string, unknown>;
type Grant = { challenge: string; nonce: string; redirectUri: string; klaim: Klaim; kunci?: CryptoKey };

export async function startFakeAccounts() {
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "uji", alg: "RS256", use: "sig" };
  const grants = new Map<string, Grant>();
  const idTokens: string[] = [];
  /** Sesi peramban di Accounts dan gangguan server, diatur oleh tes. */
  const keadaan: { sesi: Klaim | null; macet: boolean | string; rusak: string | null } = {
    sesi: null,
    /** `true` = semua alamat, teks = hanya alamat yang berakhiran itu. */
    macet: false,
    /** Alamat berakhiran ini menjawab 500. */
    rusak: null,
  };

  const server = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: handle });
  const origin = `http://127.0.0.1:${server.port}`;
  const issuer = `${origin}/api/auth`;

  async function handle(req: Request): Promise<Response> {
    const { pathname } = new URL(req.url);
    const { macet, rusak } = keadaan;
    if (macet === true || (macet && pathname.endsWith(macet))) return new Promise(() => {});
    if (rusak && pathname.endsWith(rusak)) return new Response(null, { status: 500 });
    if (pathname === "/api/auth/.well-known/openid-configuration") {
      return Response.json({
        issuer,
        authorization_endpoint: `${issuer}/oauth2/authorize`,
        token_endpoint: `${issuer}/oauth2/token`,
        jwks_uri: `${issuer}/jwks`,
        userinfo_endpoint: `${issuer}/oauth2/userinfo`,
        code_challenge_methods_supported: ["S256"],
        id_token_signing_alg_values_supported: ["RS256"],
      });
    }
    if (pathname === "/api/auth/jwks") return Response.json({ keys: [jwk] });
    if (pathname === "/api/auth/oauth2/token") {
      const form = new URLSearchParams(await req.text());
      const grant = grants.get(form.get("code") ?? "");
      grants.delete(form.get("code") ?? "");
      const basic = `Basic ${btoa(`${CLIENT_ID}:${CLIENT_SECRET}`)}`;
      const challenge = createHash("sha256").update(form.get("code_verifier") ?? "").digest("base64url");
      if (
        !grant ||
        req.headers.get("authorization") !== basic ||
        challenge !== grant.challenge ||
        form.get("redirect_uri") !== grant.redirectUri
      ) {
        return Response.json({ error: "invalid_grant" }, { status: 400 });
      }
      const idToken = await new SignJWT({ nonce: grant.nonce, ...grant.klaim })
        .setProtectedHeader({ alg: "RS256", kid: "uji" })
        .setIssuer((grant.klaim.iss as string) ?? issuer)
        .setAudience((grant.klaim.aud as string) ?? CLIENT_ID)
        .setIssuedAt()
        .setExpirationTime((grant.klaim.exp as number) ?? "12h")
        .sign(grant.kunci ?? privateKey);
      idTokens.push(idToken);
      return Response.json({ access_token: randomUUID(), token_type: "Bearer", expires_in: 3600, id_token: idToken });
    }
    return new Response(null, { status: 404 });
  }

  /** Pengguna menyetujui di Accounts: kembalikan URL callback berisi `code` dan `state`. */
  function approve(authorizeUrl: URL, klaim: Klaim, kunci?: CryptoKey): URL {
    const q = authorizeUrl.searchParams;
    const code = randomUUID();
    const redirectUri = q.get("redirect_uri")!;
    grants.set(code, { challenge: q.get("code_challenge")!, nonce: q.get("nonce")!, redirectUri, klaim, kunci });
    const url = new URL(redirectUri);
    url.searchParams.set("code", code);
    url.searchParams.set("state", q.get("state") ?? "");
    return url;
  }

  /** Accounts menolak: kembalikan URL callback berisi `error` dan `state`. */
  function tolak(authorizeUrl: URL, error: string): URL {
    const url = new URL(authorizeUrl.searchParams.get("redirect_uri")!);
    url.searchParams.set("error", error);
    url.searchParams.set("state", authorizeUrl.searchParams.get("state") ?? "");
    return url;
  }

  return {
    origin,
    keadaan,
    /** ID token yang sudah diterbitkan, terbaru di akhir. */
    idTokens,
    approve,
    tolak,
    /** `prompt=none`: langsung dijawab menurut sesi Accounts, tanpa interaksi. */
    jawabSenyap: (url: URL) => (keadaan.sesi ? approve(url, keadaan.sesi) : tolak(url, "login_required")),
    stop: () => server.stop(true),
  };
}

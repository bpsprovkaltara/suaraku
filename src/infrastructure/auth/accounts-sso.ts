import { createRemoteJWKSet, jwtVerify } from "jose";
import { customFetch, type User } from "next-auth";
import type { OIDCConfig } from "next-auth/providers";

const issuer = () => `${process.env.ACCOUNTS_URL}/api/auth`;

/**
 * Batas tiap permintaan ke Accounts. Callback yang macet menunggu dua kali (discovery, lalu
 * discovery saat mengulang), dan totalnya harus di bawah 5 detik.
 */
const TIMEOUT_MS = 2000;

/** Provider OIDC Accounts sesuai kontrak SSO lintas aplikasi. */
export function accountsProvider(): OIDCConfig<Record<string, unknown>> {
  return {
    id: "accounts",
    name: "Accounts",
    type: "oidc",
    issuer: issuer(),
    clientId: process.env.ACCOUNTS_CLIENT_ID,
    clientSecret: process.env.ACCOUNTS_CLIENT_SECRET,
    [customFetch]: ((url, init) =>
      fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) })) as typeof fetch,
    // Bawaan Auth.js hanya `pkce`.
    checks: ["pkce", "state", "nonce"],
    // Klaim email, name, dan sub sengaja dibuang; callback `signIn` mengisi pengguna dari database.
    profile: () => ({}) as User,
  };
}

let jwks: ReturnType<typeof createRemoteJWKSet> | undefined;

/**
 * Klaim `menara_id` dari ID token yang tanda tangannya sah, atau `null` bila klaimnya tidak ada.
 * Auth.js sudah memeriksa `nonce`, tetapi tidak memeriksa tanda tangan ID token.
 */
export async function verifiedMenaraId(idToken: string): Promise<string | null> {
  jwks ??= createRemoteJWKSet(new URL(`${issuer()}/jwks`), { timeoutDuration: TIMEOUT_MS });
  const { payload } = await jwtVerify(idToken, jwks, {
    issuer: issuer(),
    audience: process.env.ACCOUNTS_CLIENT_ID,
    algorithms: ["RS256"],
  });
  return typeof payload.menara_id === "string" && payload.menara_id ? payload.menara_id : null;
}

import { AsyncLocalStorage } from "node:async_hooks";
import { createRemoteJWKSet, customFetch as jwksFetch, jwksCache, jwtVerify, type JWKSCacheInput } from "jose";
import { customFetch, type User } from "next-auth";
import type { OIDCConfig } from "next-auth/providers";

const issuer = () => `${process.env.ACCOUNTS_URL}/api/auth`;

/** Batas seluruh panggilan ke Accounts dalam satu permintaan; pengguna menunggu paling lama 5 detik. */
const TIMEOUT_MS = 4000;

type AccountsCalls = { signal: AbortSignal; unavailable: boolean };
const currentCalls = new AsyncLocalStorage<AccountsCalls>();

/** Jalankan satu permintaan masuk dengan batas waktu bersama. */
export function withAccountsDeadline<T>(run: () => Promise<T>): Promise<T> {
  return currentCalls.run({ signal: AbortSignal.timeout(TIMEOUT_MS), unavailable: false }, run);
}

/** Accounts macet, terputus, atau menjawab 5xx selama permintaan ini. Auth.js menyamakannya dengan galat lain. */
export const isAccountsUnavailable = () => !!currentCalls.getStore()?.unavailable;

async function accountsFetch(url: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const calls = currentCalls.getStore();
  try {
    const res = await fetch(url, { ...init, signal: calls?.signal ?? AbortSignal.timeout(TIMEOUT_MS) });
    await res.clone().arrayBuffer(); // Isi yang macet juga gangguan.
    if (calls && res.status >= 500) calls.unavailable = true;
    return res;
  } catch (error) {
    if (calls) calls.unavailable = true;
    throw error;
  }
}

/** Provider OIDC Accounts sesuai kontrak SSO lintas aplikasi. */
export function accountsProvider(): OIDCConfig<Record<string, unknown>> {
  return {
    id: "accounts",
    name: "Accounts",
    type: "oidc",
    issuer: issuer(),
    clientId: process.env.ACCOUNTS_CLIENT_ID,
    clientSecret: process.env.ACCOUNTS_CLIENT_SECRET,
    [customFetch]: accountsFetch as typeof fetch,
    // Bawaan Auth.js hanya `pkce`.
    checks: ["pkce", "state", "nonce"],
    // Klaim email, name, dan sub sengaja dibuang; callback `signIn` mengisi pengguna dari database.
    profile: () => ({}) as User,
  };
}

// Hanya hasilnya yang dibagi: permintaan yang sedang berjalan terikat batas waktu pemiliknya.
const cachedJwks: JWKSCacheInput = {};

/**
 * Klaim `menara_id` dari ID token yang tanda tangannya sah, atau `null` bila klaimnya tidak ada.
 * Auth.js sudah memeriksa `nonce`, tetapi tidak memeriksa tanda tangan ID token.
 */
export async function verifiedMenaraId(idToken: string): Promise<string | null> {
  const jwks = createRemoteJWKSet(new URL(`${issuer()}/jwks`), { [jwksFetch]: accountsFetch, [jwksCache]: cachedJwks });
  const { payload } = await jwtVerify(idToken, jwks, {
    issuer: issuer(),
    audience: process.env.ACCOUNTS_CLIENT_ID,
    algorithms: ["RS256"],
  });
  return typeof payload.menara_id === "string" && payload.menara_id ? payload.menara_id : null;
}

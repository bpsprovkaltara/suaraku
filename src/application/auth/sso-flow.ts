import { cookies } from "next/headers";
import { decode, encode, getToken } from "next-auth/jwt";

import { isAccountsUnavailable } from "@/infrastructure/auth/accounts-sso";
import { signIn, signOut } from "@/infrastructure/auth/auth";
import { isAccountsSsoEnabled, SSO_PROBE_COOKIE } from "@/shared/config/accounts-sso";
import { getLoginSession } from "./login-session";

/** Dibawa dari titik mulai sampai callback; Auth.js membuang `next` saat gagal. */
type SsoContext = { mode: "silent" | "redirect"; next: string | null; retried: boolean };

const HOME = "/beranda";
const PROBE_SECONDS = 60;
/** Lebih panjang dari 30 menit yang diberikan Accounts untuk login pertama. */
const CONTEXT_SECONDS = 60 * 60;
/** Jawaban wajar `prompt=none`: pengguna belum masuk atau belum menautkan NIP di Accounts. */
const NOT_LOGGED_IN = new Set([
  "login_required",
  "interaction_required",
  "account_selection_required",
  "consent_required",
]);

const isHttps = () => !!process.env.NEXTAUTH_URL?.startsWith("https:");
const contextCookie = () => (isHttps() ? "__Secure-sso_ctx" : "sso_ctx");
const secret = () => process.env.AUTH_SECRET!;

async function setCookie(name: string, value: string, maxAge: number) {
  (await cookies()).set(name, value, { httpOnly: true, sameSite: "lax", path: "/", secure: isHttps(), maxAge });
}

// shortcut: satu cookie untuk seluruh peramban, jadi dua tab yang masuk bersamaan berbagi `next`
// terakhir; beri nama cookie per `state` bila itu menjadi masalah.
async function readContext(): Promise<SsoContext | null> {
  const token = (await cookies()).get(contextCookie())?.value;
  // `decode` melempar untuk cookie yang kedaluwarsa atau diubah.
  const ctx = await decode<SsoContext>({ token, secret: secret(), salt: contextCookie() }).catch(() => null);
  return ctx && { mode: ctx.mode, next: ctx.next, retried: ctx.retried };
}

/** Location relatif: di balik proxy, `req.url` memuat host internal. */
function redirectTo(location: string): Response {
  return new Response(null, { status: 302, headers: { location, "cache-control": "no-store" } });
}

function toLogin(next: string | null, error?: "sso_denied" | "sso_unavailable"): Response {
  const query = new URLSearchParams({ ...(error && { sso_error: error }), ...(next && { next }) });
  return redirectTo(query.size ? `/login?${query}` : "/login");
}

/** Navigasi biasa, bukan fetch/prefetch Next.js atau prerender peramban. Peramban lama tanpa header ini diterima. */
export function isDocumentNavigation({ method, headers }: Request): boolean {
  return method === "GET" && (headers.get("sec-fetch-dest") ?? "document") === "document" && !headers.has("sec-purpose");
}

/** Arahkan ke Accounts. Mode `silent` memakai `prompt=none` dan tidak pernah menampilkan halaman Accounts. */
export async function startSso(ctx: SsoContext): Promise<Response> {
  const silent = ctx.mode === "silent";
  if (silent) await setCookie(SSO_PROBE_COOKIE, "1", PROBE_SECONDS);
  // Auth.js sudah mencatat galatnya ke log sebelum melempar.
  const url: string | null = await signIn(
    "accounts",
    { redirect: false, redirectTo: ctx.next ?? HOME },
    silent ? { prompt: "none" } : undefined,
  ).catch(() => null);
  // Sebagian kegagalan tidak dilempar, tetapi berupa alamat halaman galat Auth.js.
  if (!url?.startsWith(`${process.env.ACCOUNTS_URL}/`)) {
    await setCookie(contextCookie(), "", 0);
    return toLogin(ctx.next, "sso_unavailable");
  }

  const token = await encode({ token: ctx, secret: secret(), salt: contextCookie(), maxAge: CONTEXT_SECONDS });
  await setCookie(contextCookie(), token, CONTEXT_SECONDS);
  return redirectTo(url);
}

/** Auth.js menandai kegagalan callback hanya lewat alamat pengalihannya. */
function isAuthJsFailure(res: Response): boolean {
  const url = URL.parse(res.headers.get("location") ?? "", "http://internal.invalid");
  return (
    !res.headers.has("location") ||
    (!!url?.searchParams.has("error") && ["/login", "/api/auth/error"].includes(url.pathname))
  );
}

/** Bungkus callback OIDC Auth.js, yang menyamakan semua galat dan membuang `next`. */
export async function finishSso(req: Request, authJsCallback: () => Promise<Response>): Promise<Response> {
  const ctx = await readContext();
  const next = ctx?.next ?? null;
  const error = new URL(req.url).searchParams.get("error");
  if (error !== null) {
    // Tanpa konteks maupun penanda, peramban menolak cookie: /login yang bersih akan memeriksa lagi tanpa henti.
    const expected = NOT_LOGGED_IN.has(error) && (ctx || (await cookies()).has(SSO_PROBE_COOKIE));
    await setCookie(contextCookie(), "", 0);
    // Jawabannya bisa tiba setelah penahan habis.
    if (expected) await setCookie(SSO_PROBE_COOKIE, "1", PROBE_SECONDS);
    return toLogin(next, expected ? undefined : "sso_denied");
  }

  const res = await authJsCallback();
  const failed = isAuthJsFailure(res);
  const signedIn = failed && !!(await getLoginSession()).user;
  // Cookie state/PKCE Auth.js habis dalam 15 menit atau tertimpa tab lain; ulangi satu kali.
  if (failed && !signedIn && ctx && !ctx.retried && !isAccountsUnavailable()) return startSso({ ...ctx, retried: true });

  await setCookie(contextCookie(), "", 0);
  if (failed && !signedIn) return toLogin(next, isAccountsUnavailable() ? "sso_unavailable" : "sso_denied");
  await setCookie(SSO_PROBE_COOKIE, "", 0);
  return signedIn ? redirectTo(next ?? HOME) : res;
}

/** Akhiri sesi Suaraku, lalu sesi Accounts bila masuknya lewat SSO. Aplikasi lain yang terbuka tetap terbuka. */
export async function logout(req: Request): Promise<Response> {
  const { redirect: loggedOutUrl } = await signOut({ redirect: false, redirectTo: "/login?logged_out=1" });
  const token = await getToken({ req, secret: secret(), secureCookie: loggedOutUrl.startsWith("https:") });
  // ID token habis bersama sesi SSO; Accounts menolak petunjuk yang sudah habis.
  if (!isAccountsSsoEnabled() || !token?.idToken || Date.now() >= (token.ssoExpiresAt ?? 0)) {
    return redirectTo("/login?logged_out=1");
  }
  const query = new URLSearchParams({ id_token_hint: token.idToken, post_logout_redirect_uri: loggedOutUrl });
  return redirectTo(`${process.env.ACCOUNTS_URL}/api/auth/oauth2/end-session?${query}`);
}

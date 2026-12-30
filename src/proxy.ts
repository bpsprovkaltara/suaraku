import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import { authConfig } from "@/infrastructure/auth/auth.config";
import { roleHome } from "@/application/rbac/home";
import { isAccountsSsoEnabled, SSO_PROBE_COOKIE } from "@/shared/config/accounts-sso";

const { auth } = NextAuth(authConfig);

// Routes reachable without a session. Everything else requires login.
const PUBLIC_PREFIXES = [
  "/login",
  "/daftar",
  "/lacak",
  "/faq",
  "/api/auth",
  "/auth/sso",
  "/api/webhooks",
  "/v/s",
];

// Exact machine endpoints (POST only) that skip the session gate; each handler
// enforces `x-cron-secret` fail-closed. Keep this list exact — no prefixes.
const CRON_PATHS = new Set([
  "/api/v1/cron/integrations/menara",
  "/api/v1/cron/tickets/sla",
  "/api/v1/cron/notifikasi",
]);

// Paths exempt from the mustChangePassword redirect. The user must be able to
// reach their account page, change-password API, auth endpoints, and sign-out.
const MUST_CHANGE_PASSWORD_ALLOWLIST = ["/akun", "/api/v1/users/me/password", "/api/auth", "/auth/sso"];

// Tanda di alamat /login bahwa pemeriksaan sesi Accounts tidak boleh berjalan otomatis.
const NO_SILENT_CHECK = ["logged_out", "local", "sso_error", "error"];

export default auth((req) => {
  const { nextUrl } = req;
  const path = nextUrl.pathname;
  // Cron handlers authenticate these machine requests (x-cron-secret) themselves.
  if (req.method === "POST" && CRON_PATHS.has(path)) {
    return NextResponse.next();
  }

  // req.auth bisa berupa sesi ber-user undefined (lihat authConfig.callbacks.session:
  // callback "InactiveUser" sengaja meng-undefined-kan user untuk memaksa guard
  // menolak request) — cek .user, bukan sekadar objek sesinya ada.
  const isLoggedIn = !!req.auth?.user;
  const isApi = path.startsWith("/api/");

  // Tamu melihat halaman depan; hanya path persis "/" yang terbuka.
  if (path === "/") {
    return isLoggedIn
      ? NextResponse.redirect(new URL(roleHome(req.auth!.user.role), nextUrl))
      : NextResponse.next();
  }

  const isPublic = PUBLIC_PREFIXES.some(
    (p) => path === p || path.startsWith(p + "/"),
  );

  if (!isLoggedIn && !isPublic) {
    // APIs get JSON 401; pages redirect to login.
    if (isApi) {
      return NextResponse.json(
        { error: { code: "AUTHENTICATION", message: "Tidak terautentikasi." } },
        { status: 401 },
      );
    }
    const url = new URL("/login", nextUrl);
    url.searchParams.set("next", path + nextUrl.search);
    return NextResponse.redirect(url);
  }

  // JWT di sini bisa milik akun yang sudah nonaktif. Halaman /login sendiri yang
  // memeriksa database lalu mengalihkan; pengalihan dari sini memicu loop dengan beranda.
  if (path === "/login") {
    // `req.auth` null = tanpa sesi sama sekali; sesi yang gugur tetap harus melihat pesannya di /login.
    const silentCheck =
      isAccountsSsoEnabled() &&
      req.method === "GET" &&
      !req.auth &&
      !req.cookies.has(SSO_PROBE_COOKIE) &&
      !NO_SILENT_CHECK.some((p) => nextUrl.searchParams.has(p));
    if (!silentCheck) return NextResponse.next();
    const url = new URL("/auth/sso/start?mode=silent", nextUrl);
    const next = nextUrl.searchParams.get("next");
    if (next) url.searchParams.set("next", next);
    return NextResponse.redirect(url);
  }

  // Enforce password-change: redirect to /akun when mustChangePassword is set,
  // unless the user is already heading to an allowed path.
  if (isLoggedIn && req.auth!.user.mustChangePassword) {
    const isAllowed = MUST_CHANGE_PASSWORD_ALLOWLIST.some(
      (p) => path === p || path.startsWith(p + "/"),
    );
    if (!isAllowed) {
      if (isApi) {
        return NextResponse.json(
          {
            error: {
              code: "AUTHORIZATION",
              message: "Anda harus mengganti kata sandi terlebih dahulu.",
            },
          },
          { status: 403 },
        );
      }
      return NextResponse.redirect(new URL("/akun", nextUrl));
    }
  }

  return NextResponse.next();
});

export const config = {
  // Skip Next internals and any path with a file extension (static assets).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};

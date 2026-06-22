import NextAuth from "next-auth";
import { NextResponse } from "next/server";

import { authConfig } from "@/infrastructure/auth/auth.config";
import { roleHome } from "@/application/rbac/home";

const { auth } = NextAuth(authConfig);

// Routes reachable without a session. Everything else requires login.
const PUBLIC_PREFIXES = ["/login", "/lacak", "/faq", "/api/auth", "/api/webhooks"];

export default auth((req) => {
  const { nextUrl } = req;
  const path = nextUrl.pathname;
  const isLoggedIn = !!req.auth;

  if (path === "/") {
    const dest = isLoggedIn ? roleHome(req.auth!.user.role) : "/login";
    return NextResponse.redirect(new URL(dest, nextUrl));
  }

  const isPublic = PUBLIC_PREFIXES.some(
    (p) => path === p || path.startsWith(p + "/"),
  );

  if (!isLoggedIn && !isPublic) {
    const url = new URL("/login", nextUrl);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  if (isLoggedIn && path === "/login") {
    return NextResponse.redirect(new URL(roleHome(req.auth!.user.role), nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  // Skip Next internals and any path with a file extension (static assets).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};

import { redirect } from "next/navigation";

import type { Role } from "@/core/entities/enums";
import { auth } from "@/infrastructure/auth/auth";
import { roleHome } from "@/application/rbac/home";

export async function getCurrentUser() {
  const session = await auth();
  return session?.user ?? null;
}

/** Server-component guard: redirect anonymous visitors to /login. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Server-component guard: require one of `roles`, else bounce to role home.
 * Also redirects users who must change their password to /akun (except when
 * already on an allowlisted path — callers on /akun should use requireUser).
 */
export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (user.mustChangePassword) redirect("/akun");
  if (!roles.includes(user.role)) redirect(roleHome(user.role));
  return user;
}

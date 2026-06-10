import { redirect } from "next/navigation";

import type { Role } from "@/generated/prisma/client";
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

/** Server-component guard: require one of `roles`, else bounce to role home. */
export async function requireRole(...roles: Role[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect(roleHome(user.role));
  return user;
}

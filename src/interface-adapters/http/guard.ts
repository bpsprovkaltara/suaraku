import type { z } from "zod";

import { AuthenticationError, AuthorizationError, ValidationError } from "@/application/errors";
import type { Role } from "@/core/entities/enums";
import { auth } from "@/infrastructure/auth/auth";

export type SessionUser = {
  id: string;
  /** Active role (the currently-selected profile). */
  role: Role;
  /** Full set of roles the user holds. */
  roles: Role[];
  mustChangePassword: boolean;
  bidangId: string | null;
  bidangSlug: string | null;
  inisial: string | null;
  name?: string | null;
};

// Step 1 — auth check. Throws 401 when anonymous; AuthError → mapErrorToHttp.
export async function requireSession(): Promise<SessionUser> {
  const session = await auth();
  if (!session?.user) throw new AuthenticationError("Tidak terautentikasi.");
  return session.user as SessionUser;
}

// Step 2 — role gate. Throws 403 when the user lacks every allowed role.
export function requireRoles(user: SessionUser, ...roles: Role[]): void {
  if (!roles.includes(user.role)) {
    throw new AuthorizationError("Anda tidak memiliki akses untuk operasi ini.");
  }
}

export function hasAdminRole(user: SessionUser): boolean {
  return user.role === "ADMIN" || user.role === "SUPERADMIN";
}

// Step 3 — Zod validate. Throws 400 with field issues on failure.
export async function parseBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ValidationError("Body bukan JSON yang valid.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? "Data tidak valid.",
      parsed.error.flatten(),
    );
  }
  return parsed.data;
}

export function parseQuery<T>(searchParams: URLSearchParams, schema: z.ZodType<T>): T {
  const parsed = schema.safeParse(Object.fromEntries(searchParams));
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ?? "Parameter tidak valid.",
      parsed.error.flatten(),
    );
  }
  return parsed.data;
}

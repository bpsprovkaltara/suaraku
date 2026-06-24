import type { Role } from "@/generated/prisma/client";

// Edge-safe: type-only import (no runtime Prisma import). Mirrors the design
// of src/application/rbac/home.ts.

export const ROLE_PRIORITY: Record<Role, number> = {
  PEGAWAI: 1,
  ADMIN: 2,
  PIMPINAN: 3,
  SUPERADMIN: 4,
};

/** The lowest-privilege role from the set — used as the default active role on login. */
export function lowestRole(roles: Role[]): Role {
  if (roles.length === 0) return "PEGAWAI";
  return roles.reduce((a, b) => (ROLE_PRIORITY[a] <= ROLE_PRIORITY[b] ? a : b));
}

/** The highest-privilege role from the set — used for display labels / handler mapping. */
export function highestRole(roles: Role[]): Role {
  if (roles.length === 0) return "PEGAWAI";
  return roles.reduce((a, b) => (ROLE_PRIORITY[a] >= ROLE_PRIORITY[b] ? a : b));
}

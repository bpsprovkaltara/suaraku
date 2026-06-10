import type { Role } from "@/generated/prisma/client";

/** Landing route for a role right after login. Type-only Role import → edge-safe. */
export function roleHome(role: Role): string {
  switch (role) {
    case "PEGAWAI":
      return "/tiket-saya";
    case "ADMIN":
      return "/kotak-masuk";
    case "SUPERADMIN":
      return "/kotak-masuk";
    case "PIMPINAN":
      return "/analitik";
    default:
      return "/login";
  }
}

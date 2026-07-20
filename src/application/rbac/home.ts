import type { Role } from "@/core/entities/enums";

/** Landing route for a role right after login. Domain Role — edge-safe. */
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

import type { Role } from "@/core/entities/enums";
import type { DefaultSession } from "next-auth";

// Augment NextAuth's Session/User/JWT with Suaraku domain fields so server &
// client code reads `session.user.role`, `.roles`, `.bidangSlug`, etc. with full typing.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      /** Active role (the currently-selected profile). Default = lowest-privilege role. */
      role: Role;
      /** Full set of roles the user holds. */
      roles: Role[];
      /** True when the user must change their password before accessing the app. */
      mustChangePassword: boolean;
      bidangId: string | null;
      bidangSlug: string | null;
      inisial: string | null;
      /** Foto pegawai dari Menara; null bila belum tertaut atau Menara tak menyediakannya. */
      foto: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    /** Full set of roles the user holds (loaded from DB on sign-in). */
    roles: Role[];
    mustChangePassword: boolean;
    bidangId: string | null;
    bidangSlug: string | null;
    inisial: string | null;
    foto: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    /** Active role (may be updated via session.update({ role })). */
    role: Role;
    roles: Role[];
    mustChangePassword: boolean;
    bidangId: string | null;
    bidangSlug: string | null;
    inisial: string | null;
    foto: string | null;
    /** Epoch ms of last DB claim refresh (Node jwt callback). */
    lastValidatedAt?: number;
    /** Cara masuk; sesi lama tanpa nilai ini berasal dari kata sandi. */
    authMethod?: "sso" | "credentials";
    /** Epoch ms batas absolut sesi SSO. Ditulis sekali saat masuk, tidak pernah diperbarui. */
    ssoExpiresAt?: number;
    /** ID token Accounts untuk keluar. Hanya di cookie terenkripsi, bukan di objek sesi. */
    idToken?: string;
    /** Set when the user is missing or inactive — session becomes unauthenticated. */
    error?: "InactiveUser";
  }
}

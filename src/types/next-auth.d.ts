import type { Role } from "@/generated/prisma/client";
import type { DefaultSession } from "next-auth";

// Augment NextAuth's Session/User/JWT with Suaraku domain fields so server &
// client code reads `session.user.role`, `.bidangSlug`, etc. with full typing.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      bidangId: string | null;
      bidangSlug: string | null;
      inisial: string | null;
    } & DefaultSession["user"];
  }

  interface User {
    role: Role;
    bidangId: string | null;
    bidangSlug: string | null;
    inisial: string | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    bidangId: string | null;
    bidangSlug: string | null;
    inisial: string | null;
  }
}

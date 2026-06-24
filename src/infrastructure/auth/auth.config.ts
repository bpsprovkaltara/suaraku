import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/generated/prisma/client";
import { lowestRole } from "@/core/entities/role-priority";

/**
 * Edge-safe NextAuth config: no Prisma / bcrypt imports so it can run inside
 * middleware (Edge runtime). The Credentials provider — which needs the DB and
 * bcrypt — is added in `auth.ts` (Node runtime only). This split is the
 * documented NextAuth v5 pattern.
 */
export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt({ token, user, trigger, session }) {
      if (user) {
        // Sign-in: populate from the authorize() result.
        token.id = user.id as string;
        token.roles = user.roles as Role[];
        token.role = lowestRole(user.roles as Role[]);
        token.mustChangePassword = user.mustChangePassword as boolean;
        token.bidangId = user.bidangId;
        token.bidangSlug = user.bidangSlug;
        token.inisial = user.inisial;
      }
      if (trigger === "update" && session) {
        // Profile switch: validate the requested role is in the user's role set.
        if (
          session.role &&
          Array.isArray(token.roles) &&
          (token.roles as Role[]).includes(session.role as Role)
        ) {
          token.role = session.role as Role;
        }
        // Clear mustChangePassword flag after the user has changed their password.
        if (session.mustChangePassword === false) {
          token.mustChangePassword = false;
        }
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role as Role;
      session.user.roles = (token.roles as Role[]) ?? [];
      session.user.mustChangePassword = (token.mustChangePassword as boolean) ?? false;
      session.user.bidangId = (token.bidangId as string | null) ?? null;
      session.user.bidangSlug = (token.bidangSlug as string | null) ?? null;
      session.user.inisial = (token.inisial as string | null) ?? null;
      return session;
    },
  },
} satisfies NextAuthConfig;

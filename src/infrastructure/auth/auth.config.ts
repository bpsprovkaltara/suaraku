import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/core/entities/enums";
import { lowestRole } from "@/core/entities/role-priority";

/** Umur sesi SSO sejak masuk, selaras dengan sesi Accounts. */
const SSO_SESSION_MS = 12 * 60 * 60 * 1000;

/**
 * Edge-safe NextAuth config: no Prisma / bcrypt imports so it can run inside
 * middleware (Edge runtime). The Credentials provider — which needs the DB and
 * bcrypt — is added in `auth.ts` (Node runtime only). This split is the
 * documented NextAuth v5 pattern.
 *
 * JWT claim refresh from DB lives in `auth.ts` (Node-only). This edge callback
 * only applies sign-in population and validated role switches — never trusts
 * client-writable security flags like `mustChangePassword`.
 */
export const authConfig = {
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    jwt({ token, user, account, trigger, session }) {
      // `maxAge` Auth.js diperpanjang setiap sesi dibaca. Batas absolut diperiksa di sini
      // karena callback ini dipakai proxy maupun auth.ts; `null` menghapus cookie sesi.
      if (token.ssoExpiresAt && Date.now() >= token.ssoExpiresAt) return null;
      if (user) {
        // Sign-in: populate from the authorize() result.
        token.id = user.id as string;
        token.roles = user.roles as Role[];
        token.role = lowestRole(user.roles as Role[]);
        token.mustChangePassword = user.mustChangePassword as boolean;
        token.bidangId = user.bidangId;
        token.bidangSlug = user.bidangSlug;
        token.inisial = user.inisial;
        token.foto = user.foto;
        token.authMethod = "credentials";
        if (account?.provider === "accounts") {
          token.authMethod = "sso";
          token.ssoExpiresAt = Date.now() + SSO_SESSION_MS;
          // Petunjuk keluar untuk Accounts. Jangan pernah disalin ke objek sesi.
          token.idToken = account.id_token;
        }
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
        // Intentionally do NOT accept mustChangePassword (or other security
        // claims) from the client — auth.ts re-reads them from the database.
      }
      return token;
    },
    session({ session, token }) {
      if (token.error === "InactiveUser") {
        // Force unauthenticated session so guards reject the request.
        return { ...session, user: undefined as unknown as typeof session.user };
      }
      session.user.id = token.id as string;
      session.user.role = token.role as Role;
      session.user.roles = (token.roles as Role[]) ?? [];
      // Pengguna SSO tidak memakai kata sandi lokal, jadi tidak ditahan untuk menggantinya.
      session.user.mustChangePassword =
        token.authMethod !== "sso" && ((token.mustChangePassword as boolean) ?? false);
      session.user.bidangId = (token.bidangId as string | null) ?? null;
      session.user.bidangSlug = (token.bidangSlug as string | null) ?? null;
      session.user.inisial = (token.inisial as string | null) ?? null;
      session.user.foto = (token.foto as string | null) ?? null;
      return session;
    },
  },
} satisfies NextAuthConfig;

import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import type { Role } from "@/core/entities/enums";
import { BcryptPasswordHasher } from "@/infrastructure/auth/BcryptPasswordHasher";
import { lowestRole } from "@/core/entities/role-priority";
import { prisma } from "@/infrastructure/database/prisma/client";
import { authConfig } from "./auth.config";
import { isLocked, recordFailure, recordSuccess } from "./login-rate-limit";

/** Re-sync JWT claims from DB at most once per this interval (ms). */
const CLAIM_REFRESH_MS = 60_000;

async function refreshClaimsFromDb(token: Record<string, unknown>) {
  const id = token.id as string | undefined;
  if (!id) return token;

  const dbUser = await prisma.user.findUnique({
    where: { id },
    include: { bidang: true },
  });

  if (!dbUser || !dbUser.aktif) {
    return { ...token, error: "InactiveUser" };
  }

  const roles = dbUser.roles as Role[];
  const activeRole = token.role as Role | undefined;
  const role =
    activeRole && roles.includes(activeRole) ? activeRole : lowestRole(roles);

  return {
    ...token,
    error: undefined,
    roles,
    role,
    mustChangePassword: dbUser.mustChangePassword,
    bidangId: dbUser.bidangId,
    bidangSlug: dbUser.bidang?.slug ?? null,
    inisial: dbUser.inisial,
    foto: dbUser.foto,
    name: dbUser.nama,
    lastValidatedAt: Date.now(),
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Kata sandi", type: "password" },
      },
      authorize: async (credentials) => {
        const username = (credentials?.username as string | undefined)
          ?.trim()
          .toLowerCase();
        const password = credentials?.password as string | undefined;
        if (!username || !password) return null;

        // Brute-force throttle: once locked, fail generically (no enumeration).
        if (await isLocked(username)) return null;

        const user = await prisma.user.findUnique({
          where: { username },
          include: { bidang: true },
        });
        if (!user || !user.aktif) {
          await recordFailure(username);
          return null;
        }

        const ok = await new BcryptPasswordHasher().verify(password, user.passwordHash);
        if (!ok) {
          await recordFailure(username);
          return null;
        }

        await recordSuccess(username);
        return {
          id: user.id,
          name: user.nama,
          roles: user.roles,
          mustChangePassword: user.mustChangePassword,
          bidangId: user.bidangId,
          bidangSlug: user.bidang?.slug ?? null,
          inisial: user.inisial,
          foto: user.foto,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, trigger, session }) {
      // Sign-in / role-switch (edge-safe rules) — never trust client security flags.
      const base = authConfig.callbacks.jwt({ token, user, trigger, session });

      const shouldRefresh =
        trigger === "update" ||
        typeof base.lastValidatedAt !== "number" ||
        Date.now() - (base.lastValidatedAt as number) > CLAIM_REFRESH_MS;

      if (shouldRefresh && base.id) {
        return refreshClaimsFromDb(base as Record<string, unknown>);
      }
      return base;
    },
  },
});

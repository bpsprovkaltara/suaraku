import NextAuth from "next-auth";
import type { JWT } from "next-auth/jwt";
import Credentials from "next-auth/providers/credentials";

import type { Role } from "@/core/entities/enums";
import type { Prisma } from "@/generated/prisma/client";
import { BcryptPasswordHasher } from "@/infrastructure/auth/BcryptPasswordHasher";
import { lowestRole } from "@/core/entities/role-priority";
import { prisma } from "@/infrastructure/database/prisma/client";
import { logWarn } from "@/infrastructure/logging/logger";
import { isAccountsSsoEnabled, isPasswordEmergencyOnly } from "@/shared/config/accounts-sso";
import { accountsProvider, verifiedMenaraId } from "./accounts-sso";
import { authConfig } from "./auth.config";
import { isLocked, recordFailure, recordSuccess } from "./login-rate-limit";

/** Re-sync JWT claims from DB at most once per this interval (ms). */
const CLAIM_REFRESH_MS = 60_000;
/** Pembanding untuk username yang tidak ada, supaya waktu jawabnya sama. Hash teks acak, bukan rahasia. */
const NO_ACCOUNT_HASH = "$2b$10$cjVH0GAEPdNxiCT5ExFqsODZUkOyxc0dL7VY6AX5WjEDWPj/Lrgge";

/** Data pengguna yang dibawa ke JWT saat masuk, sama untuk kata sandi dan SSO. */
function toAuthUser(user: Prisma.UserGetPayload<{ include: { bidang: true } }>) {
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
}

async function refreshClaimsFromDb(token: JWT): Promise<JWT> {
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
        const emergencyOnly = isAccountsSsoEnabled() && isPasswordEmergencyOnly();

        // Brute-force throttle: once locked, fail generically (no enumeration).
        if (await isLocked(username)) return null;

        const user = await prisma.user.findUnique({
          where: { username },
          include: { bidang: true },
        });
        const ok = await new BcryptPasswordHasher().verify(password, user?.passwordHash ?? NO_ACCOUNT_HASH);
        // Diperiksa sesudah hash: semua penolakan sama dengan kata sandi salah, juga waktunya.
        if (!ok || !user?.aktif || (emergencyOnly && user.menaraPegawaiId)) {
          await recordFailure(username);
          return null;
        }

        await recordSuccess(username);
        return toAuthUser(user);
      },
    }),
    ...(isAccountsSsoEnabled() ? [accountsProvider()] : []),
  ],
  events: {
    // Sesudah sesi terbit, jadi masuk yang gagal di tengah jalan tidak tercatat.
    signIn({ user, account }) {
      if (account?.provider === "credentials" && isAccountsSsoEnabled()) {
        logWarn("emergency_local_login", { userId: user.id });
      }
    },
  },
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account }) {
      if (account?.provider !== "accounts") return true;
      const menaraId = await verifiedMenaraId(account.id_token ?? "");
      const dbUser =
        menaraId &&
        (await prisma.user.findUnique({
          where: { menaraPegawaiId: menaraId, aktif: true },
          include: { bidang: true },
        }));
      // Tidak pernah membuat akun saat masuk.
      if (!dbUser) return "/login?sso_error=no_access";
      // Auth.js meneruskan objek `user` yang sama ke callback `jwt`.
      Object.assign(user, toAuthUser(dbUser));
      return true;
    },
    async jwt({ token, user, account, trigger, session }) {
      // Sign-in / role-switch (edge-safe rules) — never trust client security flags.
      const base = authConfig.callbacks.jwt({ token, user, account, trigger, session });
      if (!base) return null;
      // Sesi yang sudah gugur tetap gugur walaupun akunnya diaktifkan lagi; pengguna masuk ulang.
      if (base.error) return base;

      const shouldRefresh =
        trigger === "update" ||
        typeof base.lastValidatedAt !== "number" ||
        Date.now() - (base.lastValidatedAt as number) >= CLAIM_REFRESH_MS;

      if (shouldRefresh && base.id) {
        return refreshClaimsFromDb(base);
      }
      return base;
    },
  },
});

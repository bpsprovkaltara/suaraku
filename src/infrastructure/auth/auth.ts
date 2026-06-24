import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { prisma } from "@/infrastructure/database/prisma/client";
import { authConfig } from "./auth.config";
import { isLocked, recordFailure, recordSuccess } from "./login-rate-limit";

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
        if (isLocked(username)) return null;

        const user = await prisma.user.findUnique({
          where: { username },
          include: { bidang: true },
        });
        if (!user || !user.aktif) {
          recordFailure(username);
          return null;
        }

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
          recordFailure(username);
          return null;
        }

        recordSuccess(username);
        return {
          id: user.id,
          name: user.nama,
          roles: user.roles,
          mustChangePassword: user.mustChangePassword,
          bidangId: user.bidangId,
          bidangSlug: user.bidang?.slug ?? null,
          inisial: user.inisial,
        };
      },
    }),
  ],
});

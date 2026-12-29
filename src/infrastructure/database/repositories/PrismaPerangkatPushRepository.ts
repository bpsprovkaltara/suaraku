import type {
  IPerangkatPushRepository,
  PerangkatPush,
  PlatformPerangkat,
} from "@/core/repositories/IPerangkatPushRepository";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaPerangkatPushRepository implements IPerangkatPushRepository {
  async simpan(
    data: { userId: string; fid: string; platform: PlatformPerangkat; userAgent: string | null },
    now: Date,
  ): Promise<void> {
    await prisma.perangkatPush.upsert({
      where: { fid: data.fid },
      create: { ...data, createdAt: now, lastSeenAt: now },
      update: { userId: data.userId, platform: data.platform, userAgent: data.userAgent, lastSeenAt: now },
    });
  }

  async hapusMilik(userId: string, fid: string): Promise<boolean> {
    const { count } = await prisma.perangkatPush.deleteMany({ where: { fid, userId } });
    return count > 0;
  }

  async hapus(fid: string): Promise<void> {
    await prisma.perangkatPush.deleteMany({ where: { fid } });
  }

  async listByUser(userId: string): Promise<PerangkatPush[]> {
    return prisma.perangkatPush.findMany({
      where: { userId },
      select: { fid: true, platform: true },
      orderBy: { lastSeenAt: "desc" },
    });
  }
}

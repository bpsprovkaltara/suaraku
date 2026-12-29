import type {
  IPreferensiNotifikasiRepository,
  PreferensiNotifikasi,
} from "@/core/repositories/IPreferensiNotifikasiRepository";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaPreferensiNotifikasiRepository implements IPreferensiNotifikasiRepository {
  async ambil(userId: string): Promise<PreferensiNotifikasi | null> {
    return prisma.user.findUnique({ where: { id: userId }, select: { waDimatikan: true } });
  }

  async ubah(userId: string, data: PreferensiNotifikasi): Promise<PreferensiNotifikasi> {
    return prisma.user.update({
      where: { id: userId },
      data: { waDimatikan: data.waDimatikan },
      select: { waDimatikan: true },
    });
  }
}

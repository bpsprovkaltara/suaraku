import type { JenisKelamin, Role } from "@/core/entities/enums";
import { User } from "@/core/entities/User";
import type {
  CreateUserDTO,
  IUserRepository,
  UpdateUserDTO,
  UserFilter,
} from "@/core/repositories/IUserRepository";
import type { Prisma, User as PrismaUser } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly db: Pick<Prisma.TransactionClient, "user"> = prisma) {}

  private toDomain(row: PrismaUser): User {
    return User.create({
      id: row.id,
      nama: row.nama,
      nipBps: row.nipBps,
      nip: row.nip,
      username: row.username,
      passwordHash: row.passwordHash,
      roles: row.roles as Role[],
      mustChangePassword: row.mustChangePassword,
      inisial: row.inisial,
      unitKerja: row.unitKerja,
      nomorWa: row.nomorWa,
      aktif: row.aktif,
      bidangId: row.bidangId,
      foto: row.foto,
      menaraPegawaiId: row.menaraPegawaiId,
      email: row.email,
      jenisKelamin: row.jenisKelamin as JenisKelamin | null,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  async create(data: CreateUserDTO): Promise<User> {
    return this.toDomain(
      await this.db.user.create({
        data: {
          nama: data.nama,
          nipBps: data.nipBps ?? null,
          nip: data.nip ?? null,
          username: data.username,
          passwordHash: data.passwordHash,
          roles: data.roles,
          mustChangePassword: data.mustChangePassword ?? false,
          inisial: data.inisial ?? null,
          unitKerja: data.unitKerja ?? null,
          nomorWa: data.nomorWa ?? null,
          bidangId: data.bidangId ?? null,
          foto: data.foto ?? null,
          menaraPegawaiId: data.menaraPegawaiId ?? null,
          menaraUpdatedAt: data.menaraUpdatedAt ?? null,
          email: data.email ?? null,
          jenisKelamin: data.jenisKelamin ?? null,
        },
      }),
    );
  }

  async findById(id: string): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { id } });
    return row ? this.toDomain(row) : null;
  }

  async findByUsername(username: string): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { username } });
    return row ? this.toDomain(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { email } });
    return row ? this.toDomain(row) : null;
  }

  async list(filter?: UserFilter): Promise<User[]> {
    const rows = await this.db.user.findMany({
      where: {
        // UserFilter.role = "has this role" filter on the array column.
        roles: filter?.role ? { has: filter.role } : undefined,
        bidangId: filter?.bidangId,
        aktif: filter?.aktif,
        OR: filter?.search
          ? [
              { nama: { contains: filter.search, mode: "insensitive" } },
              { username: { contains: filter.search, mode: "insensitive" } },
            ]
          : undefined,
      },
      orderBy: { nama: "asc" },
    });
    return rows.map((r) => this.toDomain(r));
  }

  async update(id: string, data: UpdateUserDTO): Promise<User> {
    return this.toDomain(
      await this.db.user.update({
        where: { id },
        // undefined = biarkan, null = kosongkan. Jangan pakai `?? undefined` untuk kolom nullable.
        data: {
          nama: data.nama,
          nipBps: data.nipBps,
          nip: data.nip === undefined ? undefined : data.nip,
          passwordHash: data.passwordHash,
          roles: data.roles,
          mustChangePassword:
            data.mustChangePassword === undefined ? undefined : data.mustChangePassword,
          inisial: data.inisial,
          unitKerja: data.unitKerja,
          nomorWa: data.nomorWa === undefined ? undefined : data.nomorWa,
          // `menaraPegawaiId`/`menaraUpdatedAt` sengaja tak dipetakan di sini:
          // tautan Menara hanya boleh ditulis jalur sync, tak pernah lewat UpdateUser.
          foto: data.foto === undefined ? undefined : data.foto,
          bidangId: data.bidangId,
          aktif: data.aktif,
          // Keputusan admin menggantikan penanda sync, sehingga akun yang dimatikan
          // manual tak dihidupkan lagi oleh Menara.
          dinonaktifkanMenara: data.aktif === undefined ? undefined : false,
          email: data.email === undefined ? undefined : data.email,
          jenisKelamin: data.jenisKelamin === undefined ? undefined : data.jenisKelamin,
        },
      }),
    );
  }
}

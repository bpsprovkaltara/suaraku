import type { JenisKelamin, Role } from "@/core/entities/enums";
import type { User } from "@/core/entities/User";

export type CreateUserDTO = {
  nama: string;
  nipBps?: string | null;
  nip?: string | null;
  username: string;
  passwordHash: string;
  roles: Role[];
  mustChangePassword?: boolean;
  inisial?: string | null;
  unitKerja?: string | null;
  nomorWa?: string | null;
  bidangId?: string | null;
  foto?: string | null;
  menaraPegawaiId?: string | null;
  menaraUpdatedAt?: Date | null;
  /** Email untuk login mandiri & pencocokan identitas Menara. */
  email?: string | null;
  jenisKelamin?: JenisKelamin | null;
};

export type UpdateUserDTO = Partial<Omit<CreateUserDTO, "username">> & {
  aktif?: boolean;
};

export type UserFilter = {
  role?: Role;
  bidangId?: string;
  aktif?: boolean;
  search?: string;
};

export interface IUserRepository {
  create(data: CreateUserDTO): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  list(filter?: UserFilter): Promise<User[]>;
  update(id: string, data: UpdateUserDTO): Promise<User>;
}

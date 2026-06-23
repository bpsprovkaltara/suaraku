import { ValidationError } from "@/core/errors";
import type { Role } from "@/core/entities/enums";

// User — account + RBAC subject. passwordHash is held privately and never
// surfaced by toJSON(); only the infrastructure mapper reads it back.

export type UserProps = {
  id: string;
  nama: string;
  nipBps: string | null;
  nip: string | null;
  username: string;
  passwordHash: string;
  role: Role;
  inisial: string | null;
  unitKerja: string | null;
  nomorWa: string | null;
  aktif: boolean;
  bidangId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type UserPublic = Omit<UserProps, "passwordHash">;

export class User {
  private constructor(private readonly props: UserProps) {}

  static create(props: UserProps): User {
    const entity = new User(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (!this.props.nama.trim()) throw new ValidationError("Nama pengguna wajib diisi.");
    if (!this.props.username.trim()) throw new ValidationError("Username wajib diisi.");
    if (!this.props.passwordHash) throw new ValidationError("Kata sandi wajib diisi.");
    // Admins must be scoped to a bidang; super/pimpinan/pegawai are global.
    if (this.props.role === "ADMIN" && !this.props.bidangId)
      throw new ValidationError("Admin harus terhubung ke sebuah bidang.");
  }

  get id(): string {
    return this.props.id;
  }
  get nama(): string {
    return this.props.nama;
  }
  get username(): string {
    return this.props.username;
  }
  get role(): Role {
    return this.props.role;
  }
  get bidangId(): string | null {
    return this.props.bidangId;
  }
  get nomorWa(): string | null {
    return this.props.nomorWa;
  }
  get aktif(): boolean {
    return this.props.aktif;
  }
  get passwordHash(): string {
    return this.props.passwordHash;
  }

  update(patch: Partial<Omit<UserProps, "id" | "createdAt" | "updatedAt">>): User {
    return User.create({ ...this.props, ...patch, updatedAt: new Date() });
  }

  deactivate(): User {
    return this.update({ aktif: false });
  }

  // Safe projection — passwordHash intentionally omitted.
  toJSON(): UserPublic {
    const { passwordHash: _omit, ...safe } = this.props;
    void _omit;
    return safe;
  }
}

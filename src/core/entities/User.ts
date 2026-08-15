import { ValidationError } from "@/core/errors";
import type { JenisKelamin, Role } from "@/core/entities/enums";

// User — account + RBAC subject. passwordHash is held privately and never
// surfaced by toJSON(); only the infrastructure mapper reads it back.

export type UserProps = {
  id: string;
  nama: string;
  nipBps: string | null;
  nip: string | null;
  username: string;
  passwordHash: string;
  roles: readonly Role[];
  mustChangePassword: boolean;
  inisial: string | null;
  unitKerja: string | null;
  nomorWa: string | null;
  aktif: boolean;
  bidangId: string | null;
  foto: string | null;
  menaraPegawaiId: string | null;
  /** Email untuk login mandiri & pencocokan identitas Menara. Null = akun lama tanpa email. */
  email: string | null;
  /** Lokal murni Suaraku (bukan dari Menara). Null = belum diisi (user lama). */
  jenisKelamin: JenisKelamin | null;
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
    if (!this.props.roles || this.props.roles.length === 0)
      throw new ValidationError("Pengguna harus memiliki minimal satu peran.");
    // Admins must be scoped to a bidang; super/pimpinan/pegawai are global.
    if (this.props.roles.includes("ADMIN") && !this.props.bidangId)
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
  get roles(): readonly Role[] {
    return this.props.roles;
  }
  /** Convenience getter — the highest-privilege role for display / compat. */
  get role(): Role {
    // Import-free inline: find max by hard-coded priority to keep entity pure.
    const priority: Record<Role, number> = { PEGAWAI: 1, ADMIN: 2, PIMPINAN: 3, SUPERADMIN: 4 };
    return this.props.roles.reduce(
      (a, b) => (priority[a] >= priority[b] ? a : b),
      this.props.roles[0] ?? ("PEGAWAI" as Role),
    );
  }
  get mustChangePassword(): boolean {
    return this.props.mustChangePassword;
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
  get foto(): string | null {
    return this.props.foto;
  }
  /** Non-null berarti profil dimiliki Menara saat MENARA_READ_ONLY aktif. */
  get menaraPegawaiId(): string | null {
    return this.props.menaraPegawaiId;
  }
  get email(): string | null {
    return this.props.email;
  }
  get jenisKelamin(): JenisKelamin | null {
    return this.props.jenisKelamin;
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

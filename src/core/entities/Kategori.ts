import { ValidationError } from "@/core/errors";
import { SLA_JAM_MAKS } from "@/core/services/tickets/sla-policy";

// Kategori — a request category owned by exactly one Bidang.

export type KategoriProps = {
  id: string;
  slug: string;
  label: string;
  deskripsi: string | null;
  icon: string | null;
  aktif: boolean;
  /** Target penyelesaian (jam kalender); null = tanpa SLA. */
  slaJam: number | null;
  bidangId: string;
  createdAt: Date;
  updatedAt: Date;
};

export type KategoriMutableProps = Omit<KategoriProps, "id" | "createdAt" | "updatedAt">;

export class Kategori {
  private constructor(private readonly props: KategoriProps) {}

  static create(props: KategoriProps): Kategori {
    const entity = new Kategori(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (!this.props.slug.trim()) throw new ValidationError("Slug kategori wajib diisi.");
    if (!this.props.label.trim()) throw new ValidationError("Label kategori wajib diisi.");
    if (!this.props.bidangId.trim())
      throw new ValidationError("Kategori harus terhubung ke sebuah bidang.");
    const sla = this.props.slaJam ?? null;
    if (sla !== null && (!Number.isInteger(sla) || sla < 1 || sla > SLA_JAM_MAKS))
      throw new ValidationError(`Target SLA harus 1–${SLA_JAM_MAKS} jam.`);
  }

  get id(): string {
    return this.props.id;
  }
  get slug(): string {
    return this.props.slug;
  }
  get label(): string {
    return this.props.label;
  }
  get deskripsi(): string | null {
    return this.props.deskripsi;
  }
  get icon(): string | null {
    return this.props.icon;
  }
  get aktif(): boolean {
    return this.props.aktif;
  }
  get slaJam(): number | null {
    return this.props.slaJam;
  }
  get bidangId(): string {
    return this.props.bidangId;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  update(patch: Partial<KategoriMutableProps>): Kategori {
    return Kategori.create({ ...this.props, ...patch, updatedAt: new Date() });
  }

  toJSON(): KategoriProps {
    return { ...this.props };
  }
}

import { ValidationError } from "@/core/errors";

// FeedbackKategori — category for the anonymous Kritik & Saran channel (no bidang).

export type FeedbackKategoriProps = {
  id: string;
  slug: string;
  label: string;
  deskripsi: string | null;
  icon: string | null;
  aktif: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type FeedbackKategoriMutableProps = Omit<
  FeedbackKategoriProps,
  "id" | "createdAt" | "updatedAt"
>;

export class FeedbackKategori {
  private constructor(private readonly props: FeedbackKategoriProps) {}

  static create(props: FeedbackKategoriProps): FeedbackKategori {
    const entity = new FeedbackKategori(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (!this.props.slug.trim()) throw new ValidationError("Slug kategori wajib diisi.");
    if (!this.props.label.trim()) throw new ValidationError("Label kategori wajib diisi.");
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
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  update(patch: Partial<FeedbackKategoriMutableProps>): FeedbackKategori {
    return FeedbackKategori.create({ ...this.props, ...patch, updatedAt: new Date() });
  }

  toJSON(): FeedbackKategoriProps {
    return { ...this.props };
  }
}

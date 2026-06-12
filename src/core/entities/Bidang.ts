import { ValidationError } from "@/core/errors";

// Bidang — an organisational unit. Immutable: update() returns a new instance.
// Invariants enforced in the constructor via validate().

export type BidangProps = {
  id: string;
  slug: string;
  label: string;
  namaLengkap: string;
  color: string; // HSL triplet "H S% L%"
  createdAt: Date;
  updatedAt: Date;
};

export type BidangMutableProps = Omit<BidangProps, "id" | "createdAt" | "updatedAt">;

export class Bidang {
  private constructor(private readonly props: BidangProps) {}

  static create(props: BidangProps): Bidang {
    const entity = new Bidang(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (!this.props.slug.trim()) throw new ValidationError("Slug bidang wajib diisi.");
    if (!this.props.label.trim()) throw new ValidationError("Label bidang wajib diisi.");
    if (!this.props.namaLengkap.trim())
      throw new ValidationError("Nama lengkap bidang wajib diisi.");
    if (!this.props.color.trim()) throw new ValidationError("Warna bidang wajib diisi.");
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
  get namaLengkap(): string {
    return this.props.namaLengkap;
  }
  get color(): string {
    return this.props.color;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }
  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  update(patch: Partial<BidangMutableProps>): Bidang {
    return Bidang.create({ ...this.props, ...patch, updatedAt: new Date() });
  }

  toJSON(): BidangProps {
    return { ...this.props };
  }
}

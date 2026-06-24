import { ValidationError } from "@/core/errors";

// Aspirasi — a public post any employee can support & discuss. A separate
// aggregate from Ticket: no status / kategori / assignee. Display/read shapes
// live as read models in the repository interface.

export type AspirasiProps = {
  id: string;
  kode: string;
  judul: string;
  deskripsi: string;
  lokasi: string | null;
  views: number;
  pelaporId: string;
  createdAt: Date;
  updatedAt: Date;
};

export type AspirasiPatch = {
  judul: string;
  deskripsi: string;
  lokasi: string | null;
};

export class Aspirasi {
  private constructor(private readonly props: AspirasiProps) {}

  static create(props: AspirasiProps): Aspirasi {
    const entity = new Aspirasi(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (this.props.judul.trim().length < 5)
      throw new ValidationError("Judul minimal 5 karakter.");
    if (this.props.deskripsi.trim().length < 15)
      throw new ValidationError("Deskripsi minimal 15 karakter.");
  }

  // Returns a new immutable instance with edited content.
  update(patch: AspirasiPatch): Aspirasi {
    return Aspirasi.create({
      ...this.props,
      judul: patch.judul,
      deskripsi: patch.deskripsi,
      lokasi: patch.lokasi,
      updatedAt: new Date(),
    });
  }

  get id(): string {
    return this.props.id;
  }
  get kode(): string {
    return this.props.kode;
  }
  get pelaporId(): string {
    return this.props.pelaporId;
  }
  get createdAt(): Date {
    return this.props.createdAt;
  }

  toJSON(): AspirasiProps {
    return { ...this.props };
  }
}

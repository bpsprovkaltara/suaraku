import { ValidationError } from "@/core/errors";

// AnonFeedback — zero-knowledge channel. Carries NO user/IP/device link, and
// createdAt is rounded to the day to resist timing correlation.

export type AnonFeedbackProps = {
  id: string;
  isi: string;
  kategoriBebas: string | null;
  createdAt: Date;
};

export class AnonFeedback {
  private constructor(private readonly props: AnonFeedbackProps) {}

  static create(props: AnonFeedbackProps): AnonFeedback {
    const entity = new AnonFeedback(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (this.props.isi.trim().length < 5)
      throw new ValidationError("Masukan minimal 5 karakter.");
  }

  get id(): string {
    return this.props.id;
  }

  toJSON(): AnonFeedbackProps {
    return { ...this.props };
  }

  // Client-facing shape. Deliberately OMITS `id`: it is a random UUID (a cuid
  // would encode the submission time), but a stable handle per submission is
  // still not needed by any reader. Never serialise the id past this boundary.
  toPublicView(): Omit<AnonFeedbackProps, "id"> {
    return {
      isi: this.props.isi,
      kategoriBebas: this.props.kategoriBebas,
      createdAt: this.props.createdAt,
    };
  }
}

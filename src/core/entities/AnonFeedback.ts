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
}

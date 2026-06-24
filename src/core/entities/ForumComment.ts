import { ValidationError } from "@/core/errors";

// ForumComment — a discussion message on an aspirasi thread; may be flagged as
// the accepted solution. Votes are managed as part of the forum aggregate (repo).

export type ForumCommentProps = {
  id: string;
  teks: string;
  solusi: boolean;
  aspirasiId: string;
  userId: string;
  createdAt: Date;
};

export class ForumComment {
  private constructor(private readonly props: ForumCommentProps) {}

  static create(props: ForumCommentProps): ForumComment {
    const entity = new ForumComment(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (this.props.teks.trim().length < 1)
      throw new ValidationError("Komentar tidak boleh kosong.");
  }

  get id(): string {
    return this.props.id;
  }
  get aspirasiId(): string {
    return this.props.aspirasiId;
  }
  get userId(): string {
    return this.props.userId;
  }
  get solusi(): boolean {
    return this.props.solusi;
  }

  toJSON(): ForumCommentProps {
    return { ...this.props };
  }
}

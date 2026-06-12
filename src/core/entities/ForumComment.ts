import { ValidationError } from "@/core/errors";

// ForumComment — a discussion message on a ticket thread; may be flagged as the
// accepted solution. Votes are managed as part of the forum aggregate (repo).

export type ForumCommentProps = {
  id: string;
  teks: string;
  solusi: boolean;
  ticketId: string;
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
  get ticketId(): string {
    return this.props.ticketId;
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

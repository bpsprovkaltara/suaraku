import { ValidationError } from "@/core/errors";

// KbArticle — a knowledge-base Q&A entry attached to a category.

export type KbArticleProps = {
  id: string;
  pertanyaan: string;
  jawaban: string;
  tag: string | null;
  populer: boolean;
  kategoriId: string;
  createdAt: Date;
  updatedAt: Date;
};

export type KbArticleMutableProps = Omit<KbArticleProps, "id" | "createdAt" | "updatedAt">;

export class KbArticle {
  private constructor(private readonly props: KbArticleProps) {}

  static create(props: KbArticleProps): KbArticle {
    const entity = new KbArticle(props);
    entity.validate();
    return entity;
  }

  private validate(): void {
    if (this.props.pertanyaan.trim().length < 5)
      throw new ValidationError("Pertanyaan minimal 5 karakter.");
    if (this.props.jawaban.trim().length < 5)
      throw new ValidationError("Jawaban minimal 5 karakter.");
    if (!this.props.kategoriId.trim())
      throw new ValidationError("Artikel harus terhubung ke sebuah kategori.");
  }

  get id(): string {
    return this.props.id;
  }
  get kategoriId(): string {
    return this.props.kategoriId;
  }

  update(patch: Partial<KbArticleMutableProps>): KbArticle {
    return KbArticle.create({ ...this.props, ...patch, updatedAt: new Date() });
  }

  toJSON(): KbArticleProps {
    return { ...this.props };
  }
}

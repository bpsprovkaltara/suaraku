import type { KbArticle } from "@/core/entities/KbArticle";

export type CreateKbArticleDTO = {
  pertanyaan: string;
  jawaban: string;
  tag?: string | null;
  populer?: boolean;
  kategoriId: string;
};

export type UpdateKbArticleDTO = Partial<CreateKbArticleDTO>;

export type KbArticleFilter = {
  kategoriId?: string;
  populer?: boolean;
  search?: string;
};

export interface IKbArticleRepository {
  create(data: CreateKbArticleDTO): Promise<KbArticle>;
  findById(id: string): Promise<KbArticle | null>;
  list(filter?: KbArticleFilter): Promise<KbArticle[]>;
  update(id: string, data: UpdateKbArticleDTO): Promise<KbArticle>;
  delete(id: string): Promise<void>;
}

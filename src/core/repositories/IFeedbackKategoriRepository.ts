import type { FeedbackKategori } from "@/core/entities/FeedbackKategori";

export type CreateFeedbackKategoriDTO = {
  slug: string;
  label: string;
  deskripsi?: string | null;
  icon?: string | null;
  aktif?: boolean;
};

export type UpdateFeedbackKategoriDTO = Partial<CreateFeedbackKategoriDTO>;

export type FeedbackKategoriFilter = {
  aktif?: boolean;
  search?: string;
};

export interface IFeedbackKategoriRepository {
  create(data: CreateFeedbackKategoriDTO): Promise<FeedbackKategori>;
  findById(id: string): Promise<FeedbackKategori | null>;
  findBySlug(slug: string): Promise<FeedbackKategori | null>;
  list(filter?: FeedbackKategoriFilter): Promise<FeedbackKategori[]>;
  update(id: string, data: UpdateFeedbackKategoriDTO): Promise<FeedbackKategori>;
  delete(id: string): Promise<void>;
}

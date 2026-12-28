import type { Kategori } from "@/core/entities/Kategori";

export type CreateKategoriDTO = {
  slug: string;
  label: string;
  deskripsi?: string | null;
  icon?: string | null;
  aktif?: boolean;
  slaJam?: number | null;
  bidangId: string;
};

export type UpdateKategoriDTO = Partial<Omit<CreateKategoriDTO, "bidangId">> & {
  bidangId?: string;
};

export type KategoriFilter = {
  bidangId?: string;
  aktif?: boolean;
  search?: string;
};

// Read models — category enriched with its handling-bidang display fields.
export type KategoriOptionDTO = {
  slug: string;
  label: string;
  deskripsi: string | null;
  icon: string | null;
  bidangLabel: string;
  bidangColor: string;
};

export type KategoriFilterOptionDTO = { slug: string; label: string };

export interface IKategoriRepository {
  create(data: CreateKategoriDTO): Promise<Kategori>;
  findById(id: string): Promise<Kategori | null>;
  findBySlug(slug: string): Promise<Kategori | null>;
  list(filter?: KategoriFilter): Promise<Kategori[]>;
  update(id: string, data: UpdateKategoriDTO): Promise<Kategori>;
  delete(id: string): Promise<void>;
  // read models
  listOptions(): Promise<KategoriOptionDTO[]>;
  listFilterOptions(bidangId: string | null): Promise<KategoriFilterOptionDTO[]>;
}
